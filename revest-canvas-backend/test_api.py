#!/usr/bin/env python3
"""
Templates API Test Client
This script tests all endpoints of the Templates API
"""

import requests
import json
import time
from datetime import datetime
from typing import Dict, Any, List, Optional


class TestResult:
    """Class to store test results"""
    
    def __init__(self, endpoint: str, method: str, status_code: int, response_time: float, success: bool, error: Optional[str] = None, data: Optional[Dict] = None):
        self.endpoint = endpoint
        self.method = method
        self.status_code = status_code
        self.response_time = response_time
        self.success = success
        self.error = error
        self.data = data


class APITester:
    """Class to test the Templates API"""
    
    def __init__(self, base_url: str):
        self.base_url = base_url
        self.session = requests.Session()
        self.test_results: List[TestResult] = []
        self.created_template_ids: List[str] = []
        
    def test_endpoint(self, method: str, endpoint: str, data: Optional[Dict] = None, params: Optional[Dict] = None) -> TestResult:
        """Test a single endpoint and return the result"""
        url = f"{self.base_url}{endpoint}"
        start_time = time.time()
        
        try:
            if method == 'GET':
                response = self.session.get(url, params=params)
            elif method == 'POST':
                response = self.session.post(url, json=data, headers={'Content-Type': 'application/json'})
            elif method == 'PUT':
                response = self.session.put(url, json=data, headers={'Content-Type': 'application/json'})
            else:
                raise ValueError(f"Unsupported method: {method}")
                
            response_time = time.time() - start_time
            success = 200 <= response.status_code < 300
            
            try:
                response_data = response.json()
            except:
                response_data = None
                
            error = None
            if not success:
                if response_data and 'message' in response_data:
                    error = response_data['message']
                elif response_data and 'errors' in response_data:
                    error = 'Validation failed'
                else:
                    error = f"HTTP {response.status_code}"
                    
            result = TestResult(
                endpoint=endpoint,
                method=method,
                status_code=response.status_code,
                response_time=response_time,
                success=success,
                error=error,
                data=response_data
            )
            
        except Exception as e:
            response_time = time.time() - start_time
            result = TestResult(
                endpoint=endpoint,
                method=method,
                status_code=0,
                response_time=response_time,
                success=False,
                error=str(e)
            )
            
        self.test_results.append(result)
        return result
    
    def print_result(self, result: TestResult, description: str = ""):
        """Print a formatted test result"""
        if description:
            print(f"\n--- {description} ---\n")
            
        print(f"{result.method} {result.endpoint}")
        print(f"Status: {result.status_code}")
        print(f"Response Time: {result.response_time:.3f}s")
        
        if result.success:
            print("SUCCESS")
            if result.data and 'data' in result.data:
                if isinstance(result.data['data'], dict) and 'items' in result.data['data']:
                    items = result.data['data']['items']
                    total = result.data['data'].get('total', 0)
                    print(f"   Found {len(items)} templates (total: {total})")
                    if items:
                        sample = items[:2]
                        sample_str = ", ".join([f"{item.get('name', 'Unknown')} ({item.get('type', 'unknown')})" for item in sample])
                        print(f"   Sample templates: {sample_str}")
                elif isinstance(result.data['data'], dict) and '_id' in result.data['data']:
                    template = result.data['data']
                    print(f"   Template ID: {template['_id']}")
                elif isinstance(result.data['data'], dict) and 'message' in result.data['data']:
                    print(f"   {result.data['data']['message']}")
        else:
            print("FAILED")
            if result.error:
                print(f"   Error: {result.error}")
                
        if result.data and 'data' in result.data and isinstance(result.data['data'], dict):
            if 'items' in result.data['data'] and result.data['data']['items']:
                # Store the first template ID for later tests
                first_template = result.data['data']['items'][0]
                if '_id' in first_template and first_template['_id'] not in self.created_template_ids:
                    self.created_template_ids.append(first_template['_id'])
    
    def test_health_check(self):
        """Test the health check endpoint"""
        print("==================================================")
        print("TESTING HEALTH CHECK ENDPOINT")
        print("==================================================\n")
        
        result = self.test_endpoint('GET', '/health')
        self.print_result(result)
    
    def test_template_creation(self):
        """Test template creation endpoints"""
        print("==================================================")
        print("TESTING TEMPLATE CREATION")
        print("==================================================\n")
        
        templates = [
            {
                'name': 'CardPrimary',
                'description': 'A primary card component with elevation and padding',
                'type': 'ui',
                'serialized': {
                    'component': 'Card',
                    'props': {
                        'elevation': 2,
                        'variant': 'primary',
                        'padding': '16px'
                    },
                    'children': ['header', 'body', 'footer']
                },
                'version': 1,
                'tags': ['card', 'primary', 'ui']
            },
            {
                'name': 'ButtonSecondary',
                'description': 'A secondary button component',
                'type': 'ui',
                'serialized': {
                    'component': 'Button',
                    'props': {
                        'variant': 'secondary',
                        'size': 'medium'
                    }
                },
                'version': 1,
                'tags': ['button', 'secondary', 'ui']
            },
            {
                'name': 'DataTransformer',
                'description': 'A utility for transforming data structures',
                'type': 'logic',
                'serialized': {
                    'function': 'transformData',
                    'params': ['input', 'config'],
                    'returns': 'transformedData'
                },
                'version': 1,
                'tags': ['data', 'transformer', 'logic']
            },
            {
                'name': 'FormValidator',
                'description': 'A form validation utility',
                'type': 'logic',
                'serialized': {
                    'function': 'validateForm',
                    'rules': ['required', 'email', 'minLength'],
                    'returns': 'validationResult'
                },
                'version': 1,
                'tags': ['form', 'validation', 'logic']
            }
        ]
        
        for i, template in enumerate(templates, 1):
            print(f"--- Creating Template {i}: {template['name']} ---\n")
            result = self.test_endpoint('POST', '/templates', template)
            self.print_result(result, f"Creating Template {i}: {template['name']}")
            
            if not result.success:
                print("WARNING: Failed to create template {i}, continuing with next...")
    
    def test_template_retrieval(self):
        """Test template retrieval endpoints"""
        print("==================================================")
        print("TESTING TEMPLATE RETRIEVAL")
        print("==================================================\n")
        
        # Test basic retrieval
        print("--- Get all templates ---\n")
        result = self.test_endpoint('GET', '/templates')
        self.print_result(result, "Get all templates")
        
        # Test pagination
        print("--- Get with pagination ---\n")
        result = self.test_endpoint('GET', '/templates', params={'limit': 2, 'offset': 0})
        self.print_result(result, "Get with pagination")
        
        # Test sorting
        print("--- Get with sorting by name ---\n")
        result = self.test_endpoint('GET', '/templates', params={'sort': 'name'})
        self.print_result(result, "Get with sorting by name")
        
        print("--- Get with sorting by updatedAt desc ---\n")
        result = self.test_endpoint('GET', '/templates', params={'sort': '-updatedAt'})
        self.print_result(result, "Get with sorting by updatedAt desc")
        
        # Test filtering
        print("--- Filter by UI type ---\n")
        result = self.test_endpoint('GET', '/templates', params={'type': 'ui'})
        self.print_result(result, "Filter by UI type")
        
        print("--- Filter by logic type ---\n")
        result = self.test_endpoint('GET', '/templates', params={'type': 'logic'})
        self.print_result(result, "Filter by logic type")
        
        # Test tag filtering
        print("--- Filter by tag ---\n")
        result = self.test_endpoint('GET', '/templates', params={'tag': 'card'})
        self.print_result(result, "Filter by tag")
        
        print("--- Filter by another tag ---\n")
        result = self.test_endpoint('GET', '/templates', params={'tag': 'button'})
        self.print_result(result, "Filter by another tag")
        
        # Test search
        print("--- Search for 'card' ---\n")
        result = self.test_endpoint('GET', '/templates', params={'search': 'card'})
        self.print_result(result, "Search for 'card'")
        
        print("--- Search for 'button' ---\n")
        result = self.test_endpoint('GET', '/templates', params={'search': 'button'})
        self.print_result(result, "Search for 'button'")
        
        print("--- Search for 'data' ---\n")
        result = self.test_endpoint('GET', '/templates', params={'search': 'data'})
        self.print_result(result, "Search for 'data'")
        
        # Test combined filters
        print("--- UI templates with pagination ---\n")
        result = self.test_endpoint('GET', '/templates', params={'type': 'ui', 'limit': 5, 'offset': 0})
        self.print_result(result, "UI templates with pagination")
        
        print("--- Search with tag filter ---\n")
        result = self.test_endpoint('GET', '/templates', params={'search': 'component', 'tag': 'ui'})
        self.print_result(result, "Search with tag filter")
    
    def test_template_retrieval_by_id(self):
        """Test template retrieval by ID"""
        print("==================================================")
        print("TESTING TEMPLATE RETRIEVAL BY ID")
        print("==================================================\n")
        
        if not self.created_template_ids:
            print("WARNING: No templates created, skipping ID retrieval tests")
            return
            
        for template_id in self.created_template_ids[:2]:  # Test first 2 templates
            print(f"--- Getting Template by ID: {template_id} ---\n")
            result = self.test_endpoint('GET', f'/templates/{template_id}')
            self.print_result(result, f"Getting Template by ID: {template_id}")
        
        # Test invalid ID
        print("--- Testing Invalid ID ---\n")
        result = self.test_endpoint('GET', '/templates/invalid-id-123')
        self.print_result(result, "Testing Invalid ID")
    
    def test_template_updates(self):
        """Test template update endpoints"""
        print("==================================================")
        print("TESTING TEMPLATE UPDATES")
        print("==================================================\n")
        
        if not self.created_template_ids:
            print("WARNING: No templates created, skipping update tests")
            return
            
        template_id = self.created_template_ids[0]
        
        # Test full update
        print(f"--- Updating Template: {template_id} ---\n")
        update_data = {
            'description': 'Updated description with more details',
            'version': 2,
            'tags': ['updated', 'card', 'primary', 'ui', 'v2']
        }
        result = self.test_endpoint('PUT', f'/templates/{template_id}', update_data)
        self.print_result(result, f"Updating Template: {template_id}")
        
        if result.success:
            print("   Updated successfully!")
            if result.data and 'data' in result.data:
                template = result.data['data']
                print(f"   New description: {template.get('description', 'N/A')}")
                print(f"   New version: {template.get('version', 'N/A')}")
                print(f"   New tags: {template.get('tags', [])}")
        
        # Test partial update
        print(f"--- Partial Update: {template_id} ---\n")
        partial_update = {
            'tags': ['partial', 'update', 'test']
        }
        result = self.test_endpoint('PUT', f'/templates/{template_id}', partial_update)
        self.print_result(result, f"Partial Update: {template_id}")
    
    def test_error_cases(self):
        """Test various error cases"""
        print("==================================================")
        print("TESTING ERROR CASES")
        print("==================================================\n")
        
        # Test invalid template data
        print("--- Invalid template data - empty name ---\n")
        invalid_template = {
            'name': '',
            'type': 'ui',
            'serialized': {'component': 'Test'}
        }
        result = self.test_endpoint('POST', '/templates', invalid_template)
        self.print_result(result, "Invalid template data - empty name")
        
        print("--- Invalid template data - invalid type ---\n")
        invalid_template = {
            'name': 'TestTemplate',
            'type': 'invalid_type',
            'serialized': {'component': 'Test'}
        }
        result = self.test_endpoint('POST', '/templates', invalid_template)
        self.print_result(result, "Invalid template data - invalid type")
        
        print("--- Invalid template data - missing serialized ---\n")
        invalid_template = {
            'name': 'TestTemplate',
            'type': 'ui'
        }
        result = self.test_endpoint('POST', '/templates', invalid_template)
        self.print_result(result, "Invalid template data - missing serialized")
        
        # Test duplicate template creation
        print("--- Duplicate template creation ---\n")
        duplicate_template = {
            'name': 'CardPrimary',
            'type': 'ui',
            'serialized': {'component': 'Card'}
        }
        result = self.test_endpoint('POST', '/templates', duplicate_template)
        self.print_result(result, "Duplicate template creation")
        
        # Test invalid ID format
        print("--- Invalid ID format ---\n")
        result = self.test_endpoint('PUT', '/templates/invalid-id-123', {'name': 'Updated'})
        self.print_result(result, "Invalid ID format")
    
    def run_all_tests(self):
        """Run all tests"""
        print("Starting Templates API Tests")
        print(f"Base URL: {self.base_url}")
        print(f"Start Time: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n")
        
        self.test_health_check()
        self.test_template_creation()
        self.test_template_retrieval()
        self.test_template_retrieval_by_id()
        self.test_template_updates()
        self.test_error_cases()
        
        self.print_summary()
    
    def print_summary(self):
        """Print test summary"""
        print("=" * 60)
        print("TEST SUMMARY")
        print("=" * 60)
        
        total_tests = len(self.test_results)
        successful_tests = sum(1 for result in self.test_results if result.success)
        failed_tests = total_tests - successful_tests
        success_rate = (successful_tests / total_tests * 100) if total_tests > 0 else 0
        
        print(f"Total Tests: {total_tests}")
        print(f"Successful: {successful_tests}")
        print(f"Failed: {failed_tests}")
        print(f"Success Rate: {success_rate:.1f}%\n")
        
        if failed_tests > 0:
            print("Failed Tests:")
            for result in self.test_results:
                if not result.success:
                    print(f"  FAILED: {result.method} {result.endpoint} - Status: {result.status_code}")
        
        # Performance summary
        response_times = [result.response_time for result in self.test_results]
        avg_response_time = sum(response_times) / len(response_times) if response_times else 0
        fastest_response = min(response_times) if response_times else 0
        slowest_response = max(response_times) if response_times else 0
        
        print(f"\nPerformance Summary:")
        print(f"  Average Response Time: {avg_response_time:.3f}s")
        print(f"  Fastest Response: {fastest_response:.3f}s")
        print(f"  Slowest Response: {slowest_response:.3f}s")
        
        print(f"\nEnd Time: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        
        if failed_tests > 0:
            print("Some tests failed. Please check the API implementation.")
        else:
            print("All tests passed successfully!")


def main():
    """Main function"""
    base_url = "http://localhost:3050"
    
    print("Templates API Test Client")
    print("=" * 40)
    print(f"Target API: {base_url}")
    print("This script will test all endpoints of the Templates API")
    print("Make sure the API is running before executing this script!\n")
    
    # Run tests automatically without user interaction
    tester = APITester(base_url)
    tester.run_all_tests()


if __name__ == "__main__":
    main()
