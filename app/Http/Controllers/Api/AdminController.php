<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Jobs\ProcessPdfPages;
use App\Models\BorrowingRecord;
use App\Models\Resource;
use App\Models\User;
use App\Services\BorrowingService;
use App\Services\PricingService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class AdminController extends Controller
{
    public function __construct(
        private PricingService $pricing,
        private BorrowingService $borrowing,
    ) {}

    public function users()
    {
        return response()->json(User::with('activeBorrows')->paginate(50));
    }

    public function blockUser(Request $request, User $user)
    {
        $data = $request->validate(['reason' => 'required|string|max:255']);
        $user->blockAccount($data['reason']);

        return response()->json(['message' => 'User blocked.']);
    }

    public function unblockUser(User $user)
    {
        $user->unblockAccount();

        return response()->json(['message' => 'User unblocked.']);
    }

    public function resources()
    {
        return response()->json(
            Resource::withCount('activeBorrows')->paginate(50)
        );
    }

    public function uploadResource(Request $request)
    {
        $data = $request->validate([
            'title'                  => 'required|string|unique:resources',
            'subtitle'               => 'nullable|string',
            'description'            => 'nullable|string',
            'abstract'               => 'nullable|string',
            'authors'                => 'nullable|string',
            'editors'                => 'nullable|string',
            'translators'            => 'nullable|string',
            'edition'                => 'nullable|string',
            'publisher'              => 'nullable|string',
            'place_of_publication'   => 'nullable|string',
            'year_of_publication'    => 'nullable|integer|min:1000|max:2100',
            'publication_date'       => 'nullable|date',
            'isbn'                   => 'nullable|string|max:20',
            'issn'                   => 'nullable|string|max:10',
            'doi'                    => 'nullable|string',
            'volume'                 => 'nullable|string',
            'issue_number'           => 'nullable|string',
            'page_range'             => 'nullable|string',
            'series_title'           => 'nullable|string',
            'keywords'               => 'nullable|string',
            'language'               => 'nullable|string|max:10',
            'document_type'          => 'nullable|string',
            'institution'            => 'nullable|string',
            'department'             => 'nullable|string',
            'conference_name'        => 'nullable|string',
            'conference_location'    => 'nullable|string',
            'conference_date'        => 'nullable|date',
            'source_url'             => 'nullable|url',
            'date_of_access'         => 'nullable|date',
            'file_format'            => 'nullable|string',
            'file'                   => 'required|file|mimes:pdf|max:102400',
        ]);

        $path = $request->file('file')->store('resources');

        try {
            $resource = DB::transaction(function () use ($data, $path, $request) {
                return Resource::create([
                    ...$this->parseMetadata($data),
                    'file_path'        => $path,
                    'obfuscated_token' => \Illuminate\Support\Str::uuid(),
                    'file_size'        => $request->file('file')->getSize(),
                    'file_format'      => $data['file_format'] ?? 'PDF',
                    'uploaded_by'      => $request->user()->id,
                ]);
            });
        } catch (\Throwable $e) {
            Storage::delete($path);
            return response()->json(['message' => 'Upload failed: ' . $e->getMessage()], 500);
        }

        ProcessPdfPages::dispatch($resource);

        return response()->json(['resource' => $resource], 201);
    }

    private function parseMetadata(array $data): array
    {
        $splitCsv = fn(?string $v) => $v ? array_map('trim', explode(',', $v)) : null;

        return array_filter([
            'title'                => $data['title'],
            'subtitle'             => $data['subtitle'] ?? null,
            'description'          => $data['description'] ?? null,
            'abstract'             => $data['abstract'] ?? null,
            'authors'              => $splitCsv($data['authors'] ?? null),
            'editors'              => $splitCsv($data['editors'] ?? null),
            'translators'          => $splitCsv($data['translators'] ?? null),
            'edition'              => $data['edition'] ?? null,
            'publisher'            => $data['publisher'] ?? null,
            'place_of_publication' => $data['place_of_publication'] ?? null,
            'year_of_publication'  => $data['year_of_publication'] ?? null,
            'publication_date'     => $data['publication_date'] ?? null,
            'isbn'                 => $data['isbn'] ?? null,
            'issn'                 => $data['issn'] ?? null,
            'doi'                  => $data['doi'] ?? null,
            'volume'               => $data['volume'] ?? null,
            'issue_number'         => $data['issue_number'] ?? null,
            'page_range'           => $data['page_range'] ?? null,
            'series_title'         => $data['series_title'] ?? null,
            'keywords'             => $splitCsv($data['keywords'] ?? null),
            'language'             => $data['language'] ?? null,
            'document_type'        => $data['document_type'] ?? null,
            'institution'          => $data['institution'] ?? null,
            'department'           => $data['department'] ?? null,
            'conference_name'      => $data['conference_name'] ?? null,
            'conference_location'  => $data['conference_location'] ?? null,
            'conference_date'      => $data['conference_date'] ?? null,
            'source_url'           => $data['source_url'] ?? null,
            'date_of_access'       => $data['date_of_access'] ?? null,
        ], fn($v) => $v !== null);
    }

    public function deleteResource(Resource $resource)
    {
        $resource->delete();

        return response()->json(['message' => 'Resource deleted.']);
    }

    public function updatePricing(Request $request)
    {
        $data = $request->validate([
            'hour_rate'          => 'required|numeric|min:0.01',
            'day_rate'           => 'required|numeric|min:0.01',
            'premium_month_rate' => 'required|numeric|min:0.01',
        ]);

        $config = $this->pricing->updatePricing($data);

        return response()->json(['pricing' => $config]);
    }

    public function borrows()
    {
        $borrows = BorrowingRecord::with(['user:id,name,email', 'resource:id,title'])
            ->where('is_returned', false)
            ->where('expires_at', '>', now())
            ->orderByDesc('started_at')
            ->get();

        return response()->json($borrows);
    }

    public function returnBorrow(BorrowingRecord $record)
    {
        if ($record->is_returned) {
            return response()->json(['message' => 'Already returned.'], 422);
        }

        $this->borrowing->returnBorrow($record);

        return response()->json(['message' => 'Resource returned.']);
    }

    public function returnAllBorrows()
    {
        $active = BorrowingRecord::where('is_returned', false)
            ->where('expires_at', '>', now())
            ->get();

        foreach ($active as $record) {
            $this->borrowing->returnBorrow($record);
        }

        return response()->json(['returned' => $active->count()]);
    }

    public function analytics()
    {
        return response()->json([
            'total_users'         => User::count(),
            'premium_users'       => User::where('user_type', 'premium')->count(),
            'short_term_users'    => User::where('user_type', 'short_term')->count(),
            'blocked_users'       => User::where('account_blocked', true)->count(),
            'total_resources'     => Resource::count(),
            'active_borrows'      => \App\Models\BorrowingRecord::where('is_returned', false)
                ->where('expires_at', '>', now())->count(),
        ]);
    }
}
