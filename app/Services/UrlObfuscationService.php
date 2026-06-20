<?php

namespace App\Services;

use App\Models\Resource;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

class UrlObfuscationService
{
    private const TTL_HOURS = 24;

    /**
     * Generate a short-lived token for a user/resource pair.
     */
    public function generateObfuscatedToken(int $resourceId, int $userId): string
    {
        $token = hash('sha256', Str::uuid() . $resourceId . $userId . microtime());

        Cache::put(
            $this->cacheKey($token),
            ['resource_id' => $resourceId, 'user_id' => $userId],
            now()->addHours(self::TTL_HOURS)
        );

        return $token;
    }

    /**
     * Resolve a token back to its Resource, or null if invalid/expired.
     */
    public function resolveResourceFromToken(string $token): ?Resource
    {
        $data = Cache::get($this->cacheKey($token));

        if (! $data) {
            return null;
        }

        return Resource::find($data['resource_id']);
    }

    /**
     * Check that a token belongs to the given user and resource.
     */
    public function verifyToken(string $token, int $userId, int $resourceId): bool
    {
        $data = Cache::get($this->cacheKey($token));

        return $data
            && (int) $data['user_id'] === $userId
            && (int) $data['resource_id'] === $resourceId;
    }

    public function invalidateToken(string $token): void
    {
        Cache::forget($this->cacheKey($token));
    }

    private function cacheKey(string $token): string
    {
        return "obfuscated_token:{$token}";
    }
}
