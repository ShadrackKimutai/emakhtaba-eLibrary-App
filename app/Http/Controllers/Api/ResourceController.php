<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Resource;
use App\Models\ResourcePageImage;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Spatie\PdfToImage\Pdf;

class ResourceController extends Controller
{
    public function __construct() {}

    public function index(Request $request)
    {
        return response()->json(
            Resource::select('id', 'title', 'description', 'page_count', 'file_size')
                ->addSelect([
                    'cover_image_url' => ResourcePageImage::select('image_path')
                        ->whereColumn('resource_id', 'resources.id')
                        ->orderBy('page_number')
                        ->limit(1),
                ])
                ->when($request->search, fn($q, $s) => $q->where('title', 'ilike', "%{$s}%")
                    ->orWhere('description', 'ilike', "%{$s}%"))
                ->withCount('activeBorrows')
                ->paginate(20)
        );
    }

    public function show(Resource $resource)
    {
        $resource->load('pageImages')->loadCount('activeBorrows');
        $resource->cover_image_url = $resource->pageImages->first()?->image_path;
        return response()->json($resource);
    }

    public function preview(Resource $resource)
    {
        return response()->json(['pages' => $resource->getPreviewPages()]);
    }

    public function page(Request $request, Resource $resource, int $page)
    {
        $user = $request->user();

        $borrow = $user->activeBorrows()->where('resource_id', $resource->id)->first();

        if (! $borrow) {
            return response()->json(['message' => 'You do not have an active borrow for this resource.'], 403);
        }

        $image = $resource->pageImages()->where('page_number', $page)->first();

        // Generate page on demand if it hasn't been converted yet
        if (! $image) {
            $pdfPath = Storage::path($resource->file_path);

            if (! file_exists($pdfPath)) {
                return response()->json(['message' => 'Resource file not found.'], 404);
            }

            try {
                $pdf = new Pdf($pdfPath);
                $pageCount = $pdf->pageCount();

                if ($page < 1 || $page > $pageCount) {
                    return response()->json(['message' => 'Page not found.'], 404);
                }

                $dir      = "resources/{$resource->id}";
                $filename = "{$dir}/page-{$page}.jpg";

                Storage::disk('public')->makeDirectory($dir);
                $pdf->resolution(96)->quality(80)->selectPage($page)->save(Storage::disk('public')->path($filename));

                $image = ResourcePageImage::create([
                    'resource_id' => $resource->id,
                    'page_number' => $page,
                    'image_path'  => '/storage/' . $filename,
                    'file_size'   => filesize(Storage::disk('public')->path($filename)),
                ]);

                if (! $resource->page_count) {
                    $resource->update(['page_count' => $pageCount]);
                }
            } catch (\Throwable) {
                return response()->json(['message' => 'Failed to generate page.'], 500);
            }
        }

        $filePath = public_path($image->image_path);

        if (! file_exists($filePath)) {
            return response()->json(['message' => 'Page image not found.'], 404);
        }

        return response()->file($filePath, [
            'Content-Type'              => 'image/jpeg',
            'Content-Disposition'       => 'inline',
            'Cache-Control'             => 'private, no-store',
            'X-Content-Type-Options'    => 'nosniff',
        ]);
    }

    public function pagesProgress(Request $request, Resource $resource)
    {
        $borrow = $request->user()->activeBorrows()->where('resource_id', $resource->id)->first();

        if (! $borrow) {
            return response()->json(['message' => 'No active borrow for this resource.'], 403);
        }

        $total     = $resource->page_count ?? 0;
        $generated = $resource->pageImages()->count();
        $ready     = $total > 0 && $generated >= $total;
        $percent   = $total > 0 ? (int) round(($generated / $total) * 100) : 0;

        return response()->json([
            'generated' => $generated,
            'total'     => $total,
            'percent'   => $percent,
            'ready'     => $ready,
        ]);
    }

    public function borrowingInfo(Request $request, Resource $resource)
    {
        $user = $request->user();

        return response()->json([
            'resource_id'       => $resource->id,
            'is_available'      => $resource->isAvailableForUser($user),
            'already_borrowed'  => $resource->isAlreadyBorrowedByUser($user),
            'available_slots'   => $user->getAvailableBorrowSlots(),
            'active_borrows'    => $resource->getActiveBorrowCount(),
        ]);
    }
}
