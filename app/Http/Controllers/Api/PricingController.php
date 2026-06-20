<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\PricingService;
use Illuminate\Http\Request;

class PricingController extends Controller
{
    public function __construct(private PricingService $pricing) {}

    public function index()
    {
        return response()->json($this->pricing->getLatestConfig());
    }

    public function tiers()
    {
        return response()->json($this->pricing->getAllPricingTiers());
    }

    public function calculate(Request $request)
    {
        $data = $request->validate([
            'borrow_type' => 'required|in:hour,day,week,month,year,premium_month,premium_year',
        ]);

        return response()->json([
            'borrow_type' => $data['borrow_type'],
            'price'       => $this->pricing->calculatePrice($data['borrow_type']),
        ]);
    }
}
