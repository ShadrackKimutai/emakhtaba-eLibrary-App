<?php

namespace App\Mail;

use App\Models\BorrowingRecord;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class BorrowConfirmation extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(public BorrowingRecord $record) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Borrow Confirmed — ' . $this->record->resource->title,
        );
    }

    public function content(): Content
    {
        $this->record->loadMissing(['user', 'resource']);

        return new Content(
            markdown: 'emails.borrow-confirmation',
            with: [
                'userName'      => $this->record->user->name ?? $this->record->user->email,
                'resourceTitle' => $this->record->resource->title,
                'borrowType'    => ucfirst($this->record->borrow_type),
                'startedAt'     => $this->record->started_at->format('l, j F Y \a\t g:i A'),
                'expiresAt'     => $this->record->expires_at->format('l, j F Y \a\t g:i A'),
                'readUrl'       => env('FRONTEND_URL', config('app.url')) . '/resources/' . $this->record->resource_id . '/read',
            ],
        );
    }
}
