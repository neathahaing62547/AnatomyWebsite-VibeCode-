<?php

use App\Http\Controllers\Api\AnatomyController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\Ta2AnatomyController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1/anatomy')->group(function () {
    Route::get('/ta2/summary', [Ta2AnatomyController::class, 'summary']);
    Route::get('/ta2/search', [Ta2AnatomyController::class, 'search']);
    Route::get('/ta2', [Ta2AnatomyController::class, 'index']);
    Route::get('/ta2/{ta2Id}', [Ta2AnatomyController::class, 'show']);
    Route::get('/systems', [AnatomyController::class, 'systems']);
    Route::get('/systems/{id}', [AnatomyController::class, 'system']);
    Route::get('/structures', [AnatomyController::class, 'structures']);
    Route::get('/structures/{id}', [AnatomyController::class, 'structure']);
    Route::get('/structures/{id}/details', [AnatomyController::class, 'details']);
    Route::get('/structures/{id}/related', [AnatomyController::class, 'related']);
    Route::get('/search', [AnatomyController::class, 'search']);
    Route::get('/models', [AnatomyController::class, 'models']);
    Route::get('/images', [AnatomyController::class, 'images']);
});

Route::middleware(['web', 'throttle:auth'])->prefix('v1/auth')->group(function () {
    Route::get('/csrf-cookie', [AuthController::class, 'csrfCookie']);
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
    Route::get('/verify-email/{user}/{hash}', [AuthController::class, 'verifyEmail'])
        ->middleware('signed')->name('auth.verification.verify');
    Route::middleware('auth:web')->group(function () {
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::post('/verification-notification', [AuthController::class, 'resendVerification']);
        Route::get('/favorites', [AuthController::class, 'favorites']);
        Route::post('/favorites', [AuthController::class, 'addFavorite']);
        Route::delete('/favorites/{favorite}', [AuthController::class, 'removeFavorite'])->whereNumber('favorite');
    });
});
