<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ContribuableType extends Model
{
    use HasFactory;

    protected $table = 'contribuables_types';

    protected $fillable = [
        'created_by',
        'nom',
        'description',
    ];

    /**
     * Relation avec les contribuables.
     *
     * Un type peut être associé à plusieurs contribuables.
     */
    public function contribuables()
    {
        return $this->hasMany(
            Contribuable::class,
            'contribuables_type_id'
        );
    }
}
