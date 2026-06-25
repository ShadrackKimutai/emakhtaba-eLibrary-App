@component('mail::message')
# Welcome to {{ config('app.name') }}

Hi {{ $userName }},

Your short-term account has been created. Here are your login credentials:

@component('mail::table')
| | |
|:---|:---|
| Email    | {{ $email }} |
| Password | {{ $temporaryPassword }} |
@endcomponent

**Please keep this password safe.** You can use it to log in at any time.

Before you can borrow resources, you need to verify your email address. This link expires in 60 minutes.

@component('mail::button', ['url' => $verificationUrl, 'color' => 'primary'])
Verify Email & Get Started
@endcomponent

After verifying, you can log in and start browsing.

@component('mail::button', ['url' => $loginUrl, 'color' => 'success'])
Go to Login
@endcomponent

Thanks,<br>
{{ config('app.name') }}
@endcomponent
