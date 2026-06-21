<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('resources', function (Blueprint $table) {
            $table->string('subtitle')->nullable()->after('title');
            $table->json('authors')->nullable()->after('subtitle');
            $table->json('editors')->nullable()->after('authors');
            $table->json('translators')->nullable()->after('editors');
            $table->string('edition')->nullable()->after('translators');
            $table->string('publisher')->nullable()->after('edition');
            $table->string('place_of_publication')->nullable()->after('publisher');
            $table->smallInteger('year_of_publication')->nullable()->after('place_of_publication');
            $table->date('publication_date')->nullable()->after('year_of_publication');
            $table->string('isbn')->nullable()->after('publication_date');
            $table->string('issn')->nullable()->after('isbn');
            $table->string('doi')->nullable()->after('issn');
            $table->string('volume')->nullable()->after('doi');
            $table->string('issue_number')->nullable()->after('volume');
            $table->string('page_range')->nullable()->after('issue_number');
            $table->string('series_title')->nullable()->after('page_range');
            $table->text('abstract')->nullable()->after('series_title');
            $table->json('keywords')->nullable()->after('abstract');
            $table->string('language', 10)->nullable()->after('keywords');
            $table->string('document_type')->nullable()->after('language');
            $table->string('institution')->nullable()->after('document_type');
            $table->string('department')->nullable()->after('institution');
            $table->string('conference_name')->nullable()->after('department');
            $table->string('conference_location')->nullable()->after('conference_name');
            $table->date('conference_date')->nullable()->after('conference_location');
            $table->string('source_url')->nullable()->after('conference_date');
            $table->date('date_of_access')->nullable()->after('source_url');
            $table->string('file_format')->default('PDF')->after('date_of_access');
        });
    }

    public function down(): void
    {
        Schema::table('resources', function (Blueprint $table) {
            $table->dropColumn([
                'subtitle', 'authors', 'editors', 'translators', 'edition',
                'publisher', 'place_of_publication', 'year_of_publication',
                'publication_date', 'isbn', 'issn', 'doi', 'volume',
                'issue_number', 'page_range', 'series_title', 'abstract',
                'keywords', 'language', 'document_type', 'institution',
                'department', 'conference_name', 'conference_location',
                'conference_date', 'source_url', 'date_of_access', 'file_format',
            ]);
        });
    }
};
