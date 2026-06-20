<?php

namespace App\Exceptions;

use Exception;

class AccountBlockedException extends Exception
{
    public function __construct(string $reason = 'Your account has been blocked.')
    {
        parent::__construct($reason, 403);
    }
}
