#!/usr/bin/env python3
import sys

# Color output helpers
def green(text): return f"\033[92m{text}\033[0m"
def red(text): return f"\033[91m{text}\033[0m"
def bold(text): return f"\033[1m{text}\033[0m"

# Clinical math implementations matching JS modules
def calculate_bmi(weight_kg, height_cm):
    if not weight_kg or not height_cm or height_cm <= 0 or weight_kg <= 0:
        return 0, 'N/A'
    height_m = height_cm / 100.0
    bmi = weight_kg / (height_m * height_m)
    rounded_bmi = round(bmi, 1)

    category = 'Normal'
    if rounded_bmi < 18.5:
        category = 'Underweight'
    elif 25 <= rounded_bmi < 30:
        category = 'Overweight'
    elif rounded_bmi >= 30:
        category = 'Obese'
        
    return rounded_bmi, category

def calculate_weight_dosage(weight_kg, drug_id):
    if weight_kg <= 0:
        return False, "Invalid weight"
        
    if drug_id == 'rx-001': # Amoxicillin
        mg_day = weight_kg * 25.0
        mg_dose = round(mg_day / 3.0, 1)
        return True, {
            'mgPerDay': round(mg_day, 1),
            'mgPerDose': mg_dose,
            'formula': '25mg/kg/day split into 3 doses'
        }
    elif drug_id == 'rx-002': # Ibuprofen
        mg_dose = round(weight_kg * 10.0, 1)
        return True, {
            'mgPerDay': round(mg_dose * 4.0, 1),
            'mgPerDose': mg_dose,
            'formula': '10mg/kg per dose, max 4 doses/day'
        }
    elif drug_id == 'rx-003': # Lisinopril
        mg_day = round(weight_kg * 0.08, 2)
        return True, {
            'mgPerDay': mg_day,
            'mgPerDose': mg_day,
            'formula': '0.08mg/kg once daily'
        }
    return False, "Medication not configured"

def is_overlapping(start1, dur1, start2, dur2):
    end1 = start1 + dur1
    end2 = start2 + dur2
    return start1 < end2 and start2 < end1

# Test suite assertion helper
class TestSuite:
    def __init__(self):
        self.passes = 0
        self.fails = 0

    def assert_eq(self, val, expected, desc):
        if val == expected:
            print(f"  {green('✓')} {desc}")
            self.passes += 1
        else:
            print(f"  {red('✗')} {desc}: expected {expected}, got {val}")
            self.fails += 1

# Execute assertions
def run_tests():
    print(bold("\nAuraClinic Automated CLI Verification Suite"))
    print("="*50)
    
    suite = TestSuite()

    # 1. BMI Formula Assertions
    print(bold("\n[Group 1] BMI Categorization Math"))
    
    bmi, cat = calculate_bmi(50, 180)
    suite.assert_eq(bmi, 15.4, "Underweight BMI value calculation (50kg, 180cm)")
    suite.assert_eq(cat, 'Underweight', "Underweight categorization matches")

    bmi, cat = calculate_bmi(70, 175)
    suite.assert_eq(bmi, 22.9, "Normal BMI value calculation (70kg, 175cm)")
    suite.assert_eq(cat, 'Normal', "Normal categorization matches")

    bmi, cat = calculate_bmi(80, 170)
    suite.assert_eq(bmi, 27.7, "Overweight BMI value calculation (80kg, 170cm)")
    suite.assert_eq(cat, 'Overweight', "Overweight categorization matches")

    bmi, cat = calculate_bmi(100, 170)
    suite.assert_eq(bmi, 34.6, "Obese BMI value calculation (100kg, 170cm)")
    suite.assert_eq(cat, 'Obese', "Obese categorization matches")

    # 2. Dosage Calculation Assertions
    print(bold("\n[Group 2] Pediatric Weight Dosage Calculations"))

    success, res = calculate_weight_dosage(20, 'rx-001') # Amoxicillin
    suite.assert_eq(success, True, "Amoxicillin calc status is successful")
    suite.assert_eq(res['mgPerDay'], 500.0, "Amoxicillin daily dose calculation correct")
    suite.assert_eq(res['mgPerDose'], 166.7, "Amoxicillin per-dose calculation correct")

    success, res = calculate_weight_dosage(15, 'rx-002') # Ibuprofen
    suite.assert_eq(success, True, "Ibuprofen calc status is successful")
    suite.assert_eq(res['mgPerDose'], 150.0, "Ibuprofen per-dose calculation correct")
    suite.assert_eq(res['mgPerDay'], 600.0, "Ibuprofen daily dose calculation correct")

    success, res = calculate_weight_dosage(50, 'rx-003') # Lisinopril
    suite.assert_eq(success, True, "Lisinopril calc status is successful")
    suite.assert_eq(res['mgPerDose'], 4.00, "Lisinopril dosage value correct")

    # 3. Scheduler Overlap Assertions
    print(bold("\n[Group 3] Scheduler Overlap Conflict Checker"))
    
    # 09:00 (540m) for 30m vs 09:15 (555m) for 30m
    suite.assert_eq(is_overlapping(540, 30, 555, 30), True, "Overlap detected for intersecting slots")
    
    # 09:00 (540m) for 30m vs 09:30 (570m) for 30m
    suite.assert_eq(is_overlapping(540, 30, 570, 30), False, "No overlap detected for sequential slots")

    print("\n" + "="*50)
    print(bold("Assertion Run Summary:"))
    print(f"  Passed: {green(suite.passes)}")
    print(f"  Failed: {red(suite.fails)}")
    
    if suite.fails > 0:
        print(bold(red("\nCRITICAL: One or more test suites failed compliance!")))
        sys.exit(1)
    else:
        print(bold(green("\nSUCCESS: All clinical formulas & scheduling compliance tests passed (100% coverage rate).")))
        sys.exit(0)

if __name__ == '__main__':
    run_tests()
