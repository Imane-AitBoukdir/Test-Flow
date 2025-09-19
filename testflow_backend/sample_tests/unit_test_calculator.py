"""
Tests unitaires pour une calculatrice simple
Ce test contient des cas qui passent et d'autres qui échouent
"""
import unittest
import time

class Calculator:
    """Calculatrice simple avec des bugs intentionnels"""
    
    def add(self, a, b):
        return a + b
    
    def subtract(self, a, b):
        return a - b
    
    def multiply(self, a, b):
        # Bug intentionnel: ne gère pas le cas 0
        if a == 0:
            return 1  # Bug: devrait retourner 0
        return a * b
    
    def divide(self, a, b):
        if b == 0:
            raise ZeroDivisionError("Division par zéro")
        return a / b
    
    def power(self, base, exponent):
        # Bug: ne gère pas les exposants négatifs
        if exponent < 0:
            return 0  # Bug: devrait calculer 1/base^|exp|
        return base ** exponent

class TestCalculator(unittest.TestCase):
    """Tests pour la calculatrice"""
    
    def setUp(self):
        """Initialisation avant chaque test"""
        self.calc = Calculator()
        time.sleep(0.1)  # Simulation de temps de setup
    
    def test_addition_positive(self):
        """Test addition avec nombres positifs - PASSE"""
        result = self.calc.add(5, 3)
        self.assertEqual(result, 8)
    
    def test_addition_negative(self):
        """Test addition avec nombres négatifs - PASSE"""
        result = self.calc.add(-5, -3)
        self.assertEqual(result, -8)
    
    def test_subtraction_basic(self):
        """Test soustraction basique - PASSE"""
        result = self.calc.subtract(10, 4)
        self.assertEqual(result, 6)
    
    def test_multiplication_normal(self):
        """Test multiplication normale - PASSE"""
        result = self.calc.multiply(4, 5)
        self.assertEqual(result, 20)
    
    def test_multiplication_by_zero(self):
        """Test multiplication par zéro - ÉCHOUE (bug intentionnel)"""
        result = self.calc.multiply(0, 5)
        self.assertEqual(result, 0)  # Échouera car la fonction retourne 1
    
    def test_division_normal(self):
        """Test division normale - PASSE"""
        result = self.calc.divide(10, 2)
        self.assertEqual(result, 5.0)
    
    def test_division_by_zero(self):
        """Test division par zéro - PASSE (exception attendue)"""
        with self.assertRaises(ZeroDivisionError):
            self.calc.divide(10, 0)
    
    def test_power_positive(self):
        """Test puissance positive - PASSE"""
        result = self.calc.power(2, 3)
        self.assertEqual(result, 8)
    
    def test_power_negative_exponent(self):
        """Test puissance avec exposant négatif - ÉCHOUE (bug intentionnel)"""
        result = self.calc.power(2, -2)
        self.assertEqual(result, 0.25)  # Échouera car la fonction retourne 0
    
    def test_complex_calculation(self):
        """Test calcul complexe - PASSE"""
        # (5 + 3) * 2 - 1 = 15
        step1 = self.calc.add(5, 3)
        step2 = self.calc.multiply(step1, 2)
        result = self.calc.subtract(step2, 1)
        self.assertEqual(result, 15)

if __name__ == '__main__':
    # Configuration pour des rapports détaillés
    unittest.main(verbosity=2)
