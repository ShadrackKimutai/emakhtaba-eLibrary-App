<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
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

        return response()->json([
            'user'  => $user,
            'token' => $user->createToken('api')->plainTextToken,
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

        // TODO: email $temporaryPassword to the user

        return response()->json([
            'user'              => $user,
            'temporary_password' => $temporaryPassword, // remove in production
            'token'             => $user->createToken('api')->plainTextToken,
        ], 201);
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
