<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Mail\ShortTermWelcome;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function registerPremium(Request $request)
    {
        $data = $request->validate([
            'name'     => 'required|string|max:255',
            'email'    => 'required|email|unique:users',
            'password' => 'required|string|min:8|confirmed',
        ]);

        $user = User::create([
            'name'           => $data['name'],
            'email'          => $data['email'],
            'password'       => Hash::make($data['password']),
            'user_type'      => 'premium',
            'max_borrowable' => 5,
        ]);

        $user->sendEmailVerificationNotification();

        return response()->json([
            'user'              => $user,
            'token'             => $user->createToken('api')->plainTextToken,
            'verification_sent' => true,
        ], 201);
    }

    public function registerShortTerm(Request $request)
    {
        $data = $request->validate([
            'name'  => 'nullable|string|max:255',
            'email' => 'required|email|unique:users',
        ]);

        $temporaryPassword = \Illuminate\Support\Str::random(12);

        $user = User::create([
            'name'           => $data['name'] ?? null,
            'email'          => $data['email'],
            'password'       => Hash::make($temporaryPassword),
            'user_type'      => 'short_term',
            'max_borrowable' => 2,
        ]);

        Mail::to($user)->queue(new ShortTermWelcome($user, $temporaryPassword));

        return response()->json([
            'user'              => $user,
            'token'             => $user->createToken('api')->plainTextToken,
            'verification_sent' => true,
        ], 201);
    }

    public function verifyEmail(Request $request, string $id, string $hash)
    {
        $frontendUrl = env('FRONTEND_URL', config('app.url'));

        if (! $request->hasValidSignature()) {
            return redirect($frontendUrl . '/email-verified?status=invalid');
        }

        $user = User::find($id);

        if (! $user || ! hash_equals($hash, sha1($user->getEmailForVerification()))) {
            return redirect($frontendUrl . '/email-verified?status=invalid');
        }

        if ($user->hasVerifiedEmail()) {
            return redirect($frontendUrl . '/email-verified?status=already-verified');
        }

        $user->markEmailAsVerified();

        return redirect($frontendUrl . '/email-verified?status=verified');
    }

    public function resendVerification(Request $request)
    {
        $user = $request->user();

        if ($user->hasVerifiedEmail()) {
            return response()->json(['message' => 'Email already verified.'], 422);
        }

        $user->sendEmailVerificationNotification();

        return response()->json(['message' => 'Verification email sent.']);
    }

    public function login(Request $request)
    {
        $data = $request->validate([
            'email'    => 'required|email',
            'password' => 'required|string',
        ]);

        if (! Auth::attempt($data)) {
            throw ValidationException::withMessages(['email' => 'Invalid credentials.']);
        }

        $user = Auth::user();

        if ($user->account_blocked) {
            Auth::logout();
            return response()->json(['message' => $user->block_reason ?? 'Account blocked.'], 403);
        }

        return response()->json([
            'user'  => $user,
            'token' => $user->createToken('api')->plainTextToken,
        ]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Logged out.']);
    }

    public function me(Request $request)
    {
        return response()->json($request->user()->load('activeBorrows'));
    }
}
