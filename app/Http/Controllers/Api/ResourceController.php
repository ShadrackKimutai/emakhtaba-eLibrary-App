<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Resource;
use App\Models\ResourcePageImage;
use App\Services\UrlObfuscationService;
use Illuminate\Http\Request;

class ResourceController extends Controller
{
    public function __construct(private UrlObfuscationService $obfuscation) {}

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

        if (! $image) {
            return response()->json(['message' => 'Page not found.'], 404);
        }

        $token = $this->obfuscation->generateObfuscatedToken($resource->id, $user->id);

        return response()->json([
            'token'      => $token,
            'page'       => $page,
            'expires_in' => $borrow->getTimeRemaining(),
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
