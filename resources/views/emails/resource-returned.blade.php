@component('mail::message')
# Resource Returned

Hi {{ $userName }},

Your borrow of **{{ $resourceTitle }}** has ended and the resource has been returned.

@component('mail::table')
| | |
|:---|:---|
| Resource    | {{ $resourceTitle }} |
| Returned at | {{ $returnedAt }} |
@endcomponent

Thank you for using {{ config('app.name') }}. Browse the catalogue to find your next read.

@component('mail::button', ['url' => $browseUrl, 'color' => 'primary'])
Browse Resources
@endcomponent

Thanks,<br>
{{ config('app.name') }}
@endcomponent
