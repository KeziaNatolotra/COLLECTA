<?php

namespace App\Http\Controllers;

use App\Models\Fokontany;
use App\Models\Zone;
use App\Models\Marche;
use App\Models\ContribuableType;

class ReferenceController extends Controller
{
    public function fokontany()
    {
        return response()->json(
            Fokontany::orderBy('nom')->get()
        );
    }

    public function zones()
    {
        return response()->json(
            Zone::orderBy('nom')->get()
        );
    }

    public function marches()
    {
        return response()->json(
            Marche::orderBy('nom')->get()
        );
    }

    public function contribuablesTypes()
    {
        return response()->json(
            ContribuableType::orderBy('nom')->get()
        );
    }
}