<?php

namespace App\Exceptions;

use Exception;

class BorrowingNotAllowedException extends Exception
{
    public function __construct(string $message = 'Borrowing is not allowed.')
    {
        parent::__construct($message, 403);
    }
}
