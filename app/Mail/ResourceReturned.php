<?php

namespace App\Mail;

use App\Models\BorrowingRecord;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class ResourceReturned extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(public BorrowingRecord $record) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Resource Returned — ' . $this->record->resource->title,
        );
    }

    public function content(): Content
    {
        $this->record->loadMissing(['user', 'resource']);

        return new Content(
            markdown: 'emails.resource-returned',
            with: [
                'userName'      => $this->record->user->name ?? $this->record->user->email,
                'resourceTitle' => $this->record->resource->title,
                'returnedAt'    => now()->format('l, j F Y \a\t g:i A'),
                'browseUrl'     => env('FRONTEND_URL', config('app.url')) . '/',
            ],
        );
    }
}
