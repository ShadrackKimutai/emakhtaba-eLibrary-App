<?php

use App\Exceptions\AccountBlockedException;
use App\Exceptions\BorrowingNotAllowedException;
use App\Exceptions\ResourceUnavailableException;
use App\Exceptions\SubscriptionExpiredException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->statefulApi();
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*'),
        );

        foreach ([
            AccountBlockedException::class,
            BorrowingNotAllowedException::class,
            ResourceUnavailableException::class,
            SubscriptionExpiredException::class,
        ] as $exceptionClass) {
            $exceptions->renderable(function ($e, Request $request) use ($exceptionClass) {
                if ($e instanceof $exceptionClass && $request->is('api/*')) {
                    return response()->json(['message' => $e->getMessage()], $e->getCode() ?: 400);
                }
            });
        }
    })->create();
