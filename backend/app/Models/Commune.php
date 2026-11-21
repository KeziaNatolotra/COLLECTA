<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Commune extends Model
{
    public const SINGLETON_ID = 1;

    public $incrementing = false;

    protected $fillable = [
        'nom',
        'description',
    ];

    protected $keyType = 'int';
}
