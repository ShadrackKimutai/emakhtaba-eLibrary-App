<?php

namespace App\Jobs;

use App\Models\Resource;
use App\Models\ResourcePageImage;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Spatie\PdfToImage\Pdf;

class GenerateResourcePages implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $timeout = 3600;
    public int $tries   = 3;

    public function __construct(public Resource $resource) {}

    public function handle(): void
    {
        // If the borrow was returned before this job ran, do nothing
        if ($this->resource->activeBorrows()->doesntExist()) {
            return;
        }

        $pdfPath = Storage::path($this->resource->file_path);

        if (! file_exists($pdfPath)) {
            $this->fail(new \RuntimeException("PDF not found: {$pdfPath}"));
            return;
        }

        $pdf       = new Pdf($pdfPath);
        $pageCount = $pdf->pageCount();

        if (! $this->resource->page_count) {
            $this->resource->update(['page_count' => $pageCount]);
        } else {
            $pageCount = $this->resource->page_count;
        }

        $dir = "resources/{$this->resource->id}";
        Storage::disk('public')->makeDirectory($dir);

        // Ensure the directory is writable
        $dirPath = Storage::disk('public')->path($dir);
        if (! is_writable($dirPath)) {
            chmod($dirPath, 0775);
        }

        for ($page = 2; $page <= $pageCount; $page++) {
            if ($this->resource->pageImages()->where('page_number', $page)->exists()) {
                continue;
            }

            $filename   = "{$dir}/page-{$page}.jpg";
            $outputPath = Storage::disk('public')->path($filename);

            try {
                $pdf->resolution(96)->quality(80)->selectPage($page)->save($outputPath);

                ResourcePageImage::create([
                    'resource_id' => $this->resource->id,
                    'page_number' => $page,
                    'image_path'  => '/storage/' . $filename,
                    'file_size'   => filesize($outputPath),
                ]);
            } catch (\Throwable $e) {
                // Log the failure but keep generating remaining pages
                Log::warning("GenerateResourcePages: failed page {$page} for resource {$this->resource->id}: {$e->getMessage()}");
            }
        }
    }
}
