/* report.json thật từ main.py (DRIVE 01_test) */
window.REPORT = {
  "image_id": "m2_orig.png",
  "quality": {
    "status": "ungradable",
    "blur_score": 39.12,
    "mean_brightness": 116.18,
    "contrast_std": 16.83,
    "fov_coverage_ratio": 0.6648,
    "underexposed_ratio": 0.0,
    "overexposed_ratio": 0.0,
    "warnings": [
      "Severe blur detected - detail lost",
      "Low image contrast"
    ],
    "is_gradable": false
  },
  "anatomical_structures": {
    "optic_disc": {
      "detected": true,
      "area_px2": 4387.0,
      "area_mm2": 3.46,
      "horizontal_diameter_px": 69.0,
      "vertical_diameter_px": 82.0,
      "horizontal_diameter_mm": 1.94,
      "vertical_diameter_mm": 2.3
    },
    "optic_cup": {
      "detected": true,
      "area_px2": 1142.0,
      "horizontal_diameter_px": 36.0,
      "vertical_diameter_px": 41.0,
      "vertical_cdr": 0.5,
      "horizontal_cdr": 0.522,
      "cup_disc_area_ratio": 0.26,
      "anatomical_violation": false
    },
    "fovea": {
      "x": 253,
      "y": 246,
      "disc_fovea_distance_px": 174.3
    },
    "blood_vessels": {
      "density_percent": 16.09,
      "total_length_px": 7688,
      "estimated_mean_width_px": 3.65,
      "branch_point_count": 4968
    }
  },
  "lesions": [],
  "spatial_distribution": {
    "disc_fovea_distance_px": 174.3,
    "macular_involvement": false,
    "quadrant_lesion_pixels": {
      "superior_temporal": 0,
      "superior_nasal": 0,
      "inferior_temporal": 0,
      "inferior_nasal": 0
    },
    "coordinate_origin": "fovea"
  },
  "disease_predictions": {
    "diabetic_retinopathy": {
      "grade": 0,
      "grade_label": "No Apparent DR",
      "confidence": 0.9
    },
    "glaucoma": {
      "risk_score": 0.45,
      "risk_level": "borderline",
      "status": "evaluable",
      "vertical_cdr": 0.5
    },
    "hypertensive_retinopathy": {
      "risk_score": 0.15,
      "risk_level": "normal_limits"
    },
    "amd": {
      "risk_score": 0.08,
      "risk_level": "low_suspicion"
    }
  },
  "screening_status": "ungradable_repeat_image",
  "clinical_disclaimer": "Research prototype output only. Not for standalone clinical diagnosis. Any positive, borderline, or unevaluable screening flag requires examination by a licensed ophthalmologist.",
  "model_versions": {
    "vessel": "v1.0",
    "optic_disc_cup": "v1.0",
    "lesion": "v1.0",
    "classifier": "v1.0"
  }
};
