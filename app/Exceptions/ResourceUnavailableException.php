<?php

namespace App\Exceptions;

use Exception;

class ResourceUnavailableException extends Exception
{
    public function __construct(
        string $message = 'This resource is currently unavailable.',
        public readonly ?string $expiresAt = null,
    ) {
        parent::__construct($message, 409);
    }
}
