<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\PricingService;
use Illuminate\Http\Request;

class PaymentController extends Controller
{
    public function __construct(private PricingService $pricing) {}

    public function setupIntent(Request $request)
    {
        try {
            $intent = $request->user()->createSetupIntent();
        } catch (\Stripe\Exception\ApiErrorException $e) {
            return response()->json(['message' => 'Could not initialise payment: ' . $e->getMessage()], 502);
        }

        return response()->json(['client_secret' => $intent->client_secret]);
    }

    public function process(Request $request)
    {
        $data = $request->validate([
            'payment_method_id' => 'required|string',
            'borrow_type'       => 'required|string',
            'resource_id'       => 'required|exists:resources,id',
        ]);

        $amount = $this->pricing->calculatePrice($data['borrow_type']);

        try {
            $charge = $request->user()->charge(
                (int) round($amount * 100),
                $data['payment_method_id']
            );
        } catch (\Stripe\Exception\CardException $e) {
            return response()->json(['message' => $e->getMessage()], 402);
        } catch (\Stripe\Exception\ApiErrorException $e) {
            return response()->json(['message' => 'Payment failed. Please try again.'], 502);
        }

        return response()->json(['charge' => $charge, 'amount' => $amount]);
    }

    public function invoices(Request $request)
    {
        return response()->json($request->user()->invoices());
    }

    public function subscribe(Request $request)
    {
        $data = $request->validate([
            'payment_method_id' => 'required|string',
            'plan'              => 'required|in:premium_month,premium_year',
        ]);

        $priceId = config("cashier.prices.{$data['plan']}");

        try {
            $subscription = $request->user()
                ->newSubscription('default', $priceId)
                ->create($data['payment_method_id']);
        } catch (\Stripe\Exception\CardException $e) {
            return response()->json(['message' => $e->getMessage()], 402);
        } catch (\Stripe\Exception\ApiErrorException $e) {
            return response()->json(['message' => 'Subscription failed. Please try again.'], 502);
        }

        $request->user()->update([
            'subscription_start_at' => now(),
            'subscription_end_at'   => $subscription->ends_at ?? now()->addMonth(),
            'max_borrowable'        => 5,
        ]);

        return response()->json(['subscription' => $subscription]);
    }

    public function cancelSubscription(Request $request)
    {
        $request->user()->subscription('default')?->cancel();

        return response()->json(['message' => 'Subscription cancelled.']);
    }
}
