<?php

namespace App\Exceptions;

use Exception;

class ResourceUnavailableException extends Exception
{
    public function __construct(string $message = 'This resource is currently unavailable.')
    {
        parent::__construct($message, 409);
    }
}
