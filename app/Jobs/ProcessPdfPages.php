<?php

namespace App\Jobs;

use App\Models\Resource;
use App\Models\ResourcePageImage;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Storage;
use Spatie\PdfToImage\Pdf;

class ProcessPdfPages implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $timeout = 300;
    public int $tries = 2;

    public function __construct(private Resource $resource) {}

    public function handle(): void
    {
        $pdfPath = Storage::path($this->resource->file_path);

        if (! file_exists($pdfPath)) {
            $this->fail(new \RuntimeException("PDF not found: {$pdfPath}"));
            return;
        }

        try {
            $pdf = new Pdf($pdfPath);
            $pageCount = $pdf->pageCount();

            $dir = "resources/{$this->resource->id}";
            Storage::disk('public')->makeDirectory($dir);

            // Convert only page 1 for the cover image
            $filename = "{$dir}/page-1.jpg";
            $outputPath = Storage::disk('public')->path($filename);
            $pdf->resolution(96)->quality(80)->selectPage(1)->save($outputPath);

            ResourcePageImage::where('resource_id', $this->resource->id)->delete();
            ResourcePageImage::create([
                'resource_id' => $this->resource->id,
                'page_number' => 1,
                'image_path'  => '/storage/' . $filename,
                'file_size'   => filesize($outputPath),
            ]);

            $this->resource->update(['page_count' => $pageCount]);
        } catch (\Throwable $e) {
            $this->fail($e);
        }
    }
}
