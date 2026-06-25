@component('mail::message')
# Borrow Confirmed

Hi {{ $userName }},

You have successfully borrowed **{{ $resourceTitle }}**.

@component('mail::table')
| | |
|:---|:---|
| Borrow type | {{ $borrowType }} |
| Borrowed at | {{ $startedAt }} |
| Return by   | {{ $expiresAt }} |
@endcomponent

Your reading session is now active. Click below to start reading.

@component('mail::button', ['url' => $readUrl, 'color' => 'primary'])
Read Now
@endcomponent

Please note: this resource will no longer be accessible after the return date above.

Thanks,<br>
{{ config('app.name') }}
@endcomponent
