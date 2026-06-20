<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BorrowingRecord;
use App\Models\Resource;
use App\Services\BorrowingService;
use Illuminate\Http\Request;

class BorrowingController extends Controller
{
    public function __construct(private BorrowingService $borrowing) {}

    public function checkAvailability(Request $request)
    {
        $data = $request->validate([
            'resource_id' => 'required|exists:resources,id',
        ]);

        $resource = Resource::findOrFail($data['resource_id']);
        $user = $request->user();

        try {
            $this->borrowing->canUserBorrow($user, $resource);
            return response()->json(['can_borrow' => true]);
        } catch (\Exception $e) {
            return response()->json(['can_borrow' => false, 'reason' => $e->getMessage()]);
        }
    }

    public function initiate(Request $request)
    {
        $data = $request->validate([
            'resource_id' => 'required|exists:resources,id',
            'borrow_type' => 'required|in:hour,day,week,premium',
        ]);

        $resource = Resource::findOrFail($data['resource_id']);
        $record = $this->borrowing->initiateBorrow($request->user(), $resource, $data['borrow_type']);

        return response()->json(['borrow' => $record], 201);
    }

    public function confirm(Request $request)
    {
        // Payment confirmation happens here — integrate with PaymentController
        return response()->json(['message' => 'Borrow confirmed.']);
    }

    public function myResources(Request $request)
    {
        return response()->json(
            $this->borrowing->getActiveBorrows($request->user())
        );
    }

    public function countdown(Request $request, BorrowingRecord $record)
    {
        if ($record->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Forbidden.'], 403);
        }

        return response()->json([
            'seconds_remaining' => $record->getTimeRemaining(),
            'formatted'         => $record->getTimeRemainingFormatted(),
            'about_to_expire'   => $record->isAboutToExpire(),
        ]);
    }

    public function relinquish(Request $request, BorrowingRecord $record)
    {
        if ($record->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Forbidden.'], 403);
        }

        $this->borrowing->returnBorrow($record);

        return response()->json(['message' => 'Resource returned.']);
    }

    public function availableSlots(Request $request)
    {
        $user = $request->user();

        return response()->json([
            'max_borrowable'   => $user->max_borrowable,
            'active_borrows'   => $user->getActiveBorrowCount(),
            'available_slots'  => $user->getAvailableBorrowSlots(),
        ]);
    }
}
