<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ResourceController;
use App\Http\Controllers\Api\BorrowingController;
use App\Http\Controllers\Api\PricingController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\AdminController;

// ── Public ────────────────────────────────────────────────────────────────────
Route::prefix('auth')->group(function () {
    Route::post('register-premium',   [AuthController::class, 'registerPremium']);
    Route::post('register-shortterm', [AuthController::class, 'registerShortTerm']);
    Route::post('login',              [AuthController::class, 'login']);
    Route::get('email/verify/{id}/{hash}', [AuthController::class, 'verifyEmail'])
        ->name('verification.verify');
});

Route::get('resources',                       [ResourceController::class, 'index']);
Route::get('resources/{resource}',            [ResourceController::class, 'show']);
Route::get('resources/{resource}/preview',    [ResourceController::class, 'preview']);

Route::get('pricing',                         [PricingController::class, 'index']);
Route::post('pricing/calculate',              [PricingController::class, 'calculate']);
Route::get('pricing/tiers',                   [PricingController::class, 'tiers']);

// ── Authenticated ─────────────────────────────────────────────────────────────
Route::middleware('auth:sanctum')->group(function () {

    // Auth
    Route::post('auth/logout',          [AuthController::class, 'logout']);
    Route::get('auth/me',               [AuthController::class, 'me']);
    Route::post('auth/email/resend',    [AuthController::class, 'resendVerification']);

    // Resources (protected)
    Route::get('resources/{resource}/pages/{page}',        [ResourceController::class, 'page']);
    Route::get('resources/{resource}/pages-progress',      [ResourceController::class, 'pagesProgress']);
    Route::get('resources/{resource}/borrowing-info',      [ResourceController::class, 'borrowingInfo']);

    // Borrowing
    Route::prefix('borrowing')->group(function () {
        Route::post('check-availability',          [BorrowingController::class, 'checkAvailability']);
        Route::post('initiate',                    [BorrowingController::class, 'initiate']);
        Route::post('confirm',                     [BorrowingController::class, 'confirm']);
        Route::get('my-resources',                 [BorrowingController::class, 'myResources']);
        Route::get('{record}/countdown',           [BorrowingController::class, 'countdown']);
        Route::post('{record}/relinquish',         [BorrowingController::class, 'relinquish']);
        Route::get('available-slots',              [BorrowingController::class, 'availableSlots']);
    });

    // Payment
    Route::prefix('payment')->group(function () {
        Route::post('setup-intent',                [PaymentController::class, 'setupIntent']);
        Route::post('process',                     [PaymentController::class, 'process']);
        Route::get('invoices',                     [PaymentController::class, 'invoices']);
        Route::post('subscription/create',         [PaymentController::class, 'subscribe']);
        Route::post('subscription/cancel',         [PaymentController::class, 'cancelSubscription']);
    });

    // Admin
    Route::prefix('admin')->middleware('can:admin')->group(function () {
        Route::get('users',                        [AdminController::class, 'users']);
        Route::post('users/{user}/block',          [AdminController::class, 'blockUser']);
        Route::post('users/{user}/unblock',        [AdminController::class, 'unblockUser']);
        Route::get('resources',                    [AdminController::class, 'resources']);
        Route::post('resources/upload',            [AdminController::class, 'uploadResource']);
        Route::delete('resources/{resource}',      [AdminController::class, 'deleteResource']);
        Route::post('pricing/update',              [AdminController::class, 'updatePricing']);
        Route::get('analytics',                    [AdminController::class, 'analytics']);
        Route::get('borrows',                      [AdminController::class, 'borrows']);
        Route::post('borrows/return-all',          [AdminController::class, 'returnAllBorrows']);
        Route::post('borrows/{record}/return',     [AdminController::class, 'returnBorrow']);
    });
});
