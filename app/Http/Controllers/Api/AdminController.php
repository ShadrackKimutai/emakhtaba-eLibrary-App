<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Resource;
use App\Models\User;
use App\Services\PricingService;
use Illuminate\Http\Request;

class AdminController extends Controller
{
    public function __construct(private PricingService $pricing) {}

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
            'title'       => 'required|string|unique:resources',
            'description' => 'nullable|string',
            'file'        => 'required|file|mimes:pdf|max:102400',
        ]);

        $path = $request->file('file')->store('resources');

        $resource = Resource::create([
            'title'            => $data['title'],
            'description'      => $data['description'] ?? null,
            'file_path'        => $path,
            'obfuscated_token' => \Illuminate\Support\Str::uuid(),
            'file_size'        => $request->file('file')->getSize(),
            'uploaded_by'      => $request->user()->id,
        ]);

        // TODO: dispatch PDF-to-image conversion job

        return response()->json(['resource' => $resource], 201);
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
