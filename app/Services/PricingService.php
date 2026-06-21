<?php

namespace App\Services;

use App\Models\PricingConfig;

class PricingService
{
    public function getLatestConfig(): PricingConfig
    {
        $config = PricingConfig::latest()->first();

        if (! $config) {
            abort(503, 'Pricing has not been configured yet. Please contact an administrator.');
        }

        return $config;
    }

    public function calculatePrice(string $borrowType): float
    {
        return $this->getLatestConfig()->calculatePrice($borrowType);
    }

    public function getAllPricingTiers(): array
    {
        $config = $this->getLatestConfig();

        return [
            'short_term' => [
                ['type' => 'hour',  'label' => '1 Hour',  'price' => $config->calculatePrice('hour')],
                ['type' => 'day',   'label' => '1 Day',   'price' => $config->calculatePrice('day')],
                ['type' => 'week',  'label' => '1 Week',  'price' => $config->calculatePrice('week')],
                ['type' => 'month', 'label' => '1 Month', 'price' => $config->calculatePrice('month')],
                ['type' => 'year',  'label' => '1 Year',  'price' => $config->calculatePrice('year')],
            ],
            'premium' => [
                ['type' => 'premium_month', 'label' => 'Premium Monthly', 'price' => $config->calculatePrice('premium_month')],
                ['type' => 'premium_year',  'label' => 'Premium Yearly',  'price' => $config->calculatePrice('premium_year')],
            ],
        ];
    }

    public function updatePricing(array $data): PricingConfig
    {
        $this->validatePricing($data);

        return PricingConfig::create([
            'hour_rate'          => $data['hour_rate'],
            'day_rate'           => $data['day_rate'],
            'premium_month_rate' => $data['premium_month_rate'],
        ]);
    }

    public function validatePricing(array $data): void
    {
        $required = ['hour_rate', 'day_rate', 'premium_month_rate'];

        foreach ($required as $field) {
            if (! isset($data[$field]) || $data[$field] <= 0) {
                throw new \InvalidArgumentException("{$field} must be a positive number.");
            }
        }

        if ($data['day_rate'] <= $data['hour_rate']) {
            throw new \InvalidArgumentException('day_rate must be greater than hour_rate.');
        }
    }
}
