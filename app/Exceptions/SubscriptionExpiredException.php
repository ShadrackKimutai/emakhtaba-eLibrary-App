<?php

namespace App\Exceptions;

use Exception;

class SubscriptionExpiredException extends Exception
{
    public function __construct(string $message = 'Subscription Expired.')
    {
        parent::__construct($message, 402);
    }
}
