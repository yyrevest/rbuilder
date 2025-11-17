#!/usr/bin/env python3
"""
Templates API Setup Script
This script sets up the entire Templates API project from scratch:
1. Checks if Docker Desktop is running
2. Cleans up any existing instances
3. Sets up the project dependencies
4. Builds and starts the Docker containers
5. Runs the API tests
6. Provides a summary of the setup
"""

import os
import sys
import subprocess
import time
import json
import requests
from pathlib import Path
from typing import Dict, List, Optional, Tuple


class SetupManager:
    """Manages the complete setup process for the Templates API"""
    
    def __init__(self):
        self.project_dir = Path.cwd()
        self.docker_running = False
        self.containers_running = False
        self.api_healthy = False
        self.test_results = {}
        
    def print_header(self, title: str):
        """Print a formatted header"""
        print("\n" + "=" * 60)
        print(f" {title}")
        print("=" * 60)
    
    def print_step(self, step: str, status: str = ""):
        """Print a formatted step"""
        if status:
            print(f"[SETUP] {step} - {status}")
        else:
            print(f"[SETUP] {step}")
    
    def print_success(self, message: str):
        """Print a success message"""
        print(f"[SUCCESS] {message}")
    
    def print_error(self, message: str):
        """Print an error message"""
        print(f"[ERROR] {message}")
    
    def print_warning(self, message: str):
        """Print a warning message"""
        print(f"[WARNING] {message}")
    
    def print_info(self, message: str):
        """Print an info message"""
        print(f"[INFO] {message}")
    
    def run_command(self, command: List[str], check: bool = True, capture_output: bool = False) -> Tuple[int, str, str]:
        """Run a shell command and return the result"""
        try:
            if capture_output:
                result = subprocess.run(command, capture_output=True, text=True, check=check)
                return result.returncode, result.stdout, result.stderr
            else:
                result = subprocess.run(command, check=check)
                return result.returncode, "", ""
        except subprocess.CalledProcessError as e:
            if capture_output:
                return e.returncode, e.stdout, e.stderr
            else:
                return e.returncode, "", str(e)
        except FileNotFoundError:
            return 1, "", f"Command not found: {command[0]}"
    
    def check_docker_desktop(self) -> bool:
        """Check if Docker Desktop is running"""
        self.print_step("Checking Docker Desktop status")
        
        try:
            # Check if docker command is available
            returncode, stdout, stderr = self.run_command(["docker", "--version"], capture_output=True)
            if returncode != 0:
                self.print_error("Docker is not installed or not in PATH")
                return False
            
            # Check if Docker daemon is running
            returncode, stdout, stderr = self.run_command(["docker", "info"], capture_output=True)
            if returncode != 0:
                self.print_error("Docker daemon is not running. Please start Docker Desktop.")
                return False
            
            # Extract Docker version
            version_line = stdout.strip().split('\n')[0]
            self.print_success(f"Docker is running: {version_line}")
            self.docker_running = True
            return True
            
        except Exception as e:
            self.print_error(f"Error checking Docker: {e}")
            return False
    
    def cleanup_existing_instances(self):
        """Clean up any existing Docker containers and images"""
        self.print_step("Cleaning up existing instances")
        
        try:
            # Stop and remove containers
            self.run_command(["docker-compose", "down", "-v"], check=False)
            
            # Remove any dangling containers
            self.run_command(["docker", "container", "prune", "-f"], check=False)
            
            # Remove any dangling images
            self.run_command(["docker", "image", "prune", "-f"], check=False)
            
            # Remove any dangling volumes
            self.run_command(["docker", "volume", "prune", "-f"], check=False)
            
            # Remove any dangling networks
            self.run_command(["docker", "network", "prune", "-f"], check=False)
            
            self.print_success("Cleanup completed")
            
        except Exception as e:
            self.print_warning(f"Cleanup had some issues: {e}")
    
    def check_project_files(self) -> bool:
        """Check if all required project files exist"""
        self.print_step("Checking project files")
        
        required_files = [
            "package.json",
            "tsconfig.json",
            "docker-compose.yml",
            "Dockerfile",
            "src/app.ts",
            "src/server.ts",
            "test_api.py"
        ]
        
        missing_files = []
        for file in required_files:
            if not (self.project_dir / file).exists():
                missing_files.append(file)
        
        if missing_files:
            self.print_error(f"Missing required files: {', '.join(missing_files)}")
            return False
        
        self.print_success("All required project files found")
        return True
    
    def setup_node_dependencies(self) -> bool:
        """Install Node.js dependencies"""
        self.print_step("Setting up Node.js dependencies")
        
        try:
            # Check if Node.js is installed
            returncode, stdout, stderr = self.run_command(["node", "--version"], capture_output=True)
            if returncode != 0:
                self.print_error("Node.js is not installed. Please install Node.js LTS.")
                return False
            
            node_version = stdout.strip()
            self.print_info(f"Node.js version: {node_version}")
            
            # Install dependencies
            self.print_info("Installing npm dependencies...")
            returncode, stdout, stderr = self.run_command(["npm", "install"], capture_output=True)
            if returncode != 0:
                self.print_error(f"Failed to install npm dependencies: {stderr}")
                return False
            
            self.print_success("Node.js dependencies installed successfully")
            return True
            
        except Exception as e:
            self.print_error(f"Error setting up Node.js dependencies: {e}")
            return False
    
    def build_docker_image(self) -> bool:
        """Build the Docker image"""
        self.print_step("Building Docker image")
        
        try:
            self.print_info("Building Docker image (this may take a few minutes)...")
            returncode, stdout, stderr = self.run_command(["docker-compose", "build"], capture_output=True)
            
            if returncode != 0:
                self.print_error(f"Failed to build Docker image: {stderr}")
                return False
            
            self.print_success("Docker image built successfully")
            return True
            
        except Exception as e:
            self.print_error(f"Error building Docker image: {e}")
            return False
    
    def start_services(self) -> bool:
        """Start the Docker services"""
        self.print_step("Starting Docker services")
        
        try:
            self.print_info("Starting MongoDB and API services...")
            returncode, stdout, stderr = self.run_command(["docker-compose", "up", "-d"], capture_output=True)
            
            if returncode != 0:
                self.print_error(f"Failed to start services: {stderr}")
                return False
            
            self.print_success("Docker services started")
            return True
            
        except Exception as e:
            self.print_error(f"Error starting services: {e}")
            return False
    
    def wait_for_services(self, timeout: int = 120) -> bool:
        """Wait for services to be healthy"""
        self.print_step("Waiting for services to be healthy")
        
        start_time = time.time()
        mongodb_healthy = False
        api_healthy = False
        
        while time.time() - start_time < timeout:
            try:
                # Check MongoDB health
                if not mongodb_healthy:
                    returncode, stdout, stderr = self.run_command(["docker-compose", "ps", "mongodb"], capture_output=True)
                    if "healthy" in stdout:
                        mongodb_healthy = True
                        self.print_info("MongoDB is healthy")
                
                # Check API health
                if not api_healthy:
                    try:
                        response = requests.get("http://localhost:3050/health", timeout=5)
                        if response.status_code == 200:
                            api_healthy = True
                            self.print_info("API is healthy")
                    except:
                        pass
                
                if mongodb_healthy and api_healthy:
                    self.print_success("All services are healthy")
                    self.containers_running = True
                    self.api_healthy = True
                    return True
                
                time.sleep(2)
                
            except Exception as e:
                self.print_warning(f"Health check error: {e}")
                time.sleep(2)
        
        self.print_error("Timeout waiting for services to be healthy")
        return False
    
    def run_api_tests(self) -> bool:
        """Run the API test script"""
        self.print_step("Running API tests")
        
        try:
            self.print_info("Executing API test suite...")
            returncode, stdout, stderr = self.run_command(["python3", "test_api.py"], capture_output=True)
            
            if returncode != 0:
                self.print_warning(f"API tests had issues: {stderr}")
            
            # Parse test results from output
            self.parse_test_results(stdout)
            
            self.print_success("API tests completed")
            return True
            
        except Exception as e:
            self.print_error(f"Error running API tests: {e}")
            return False
    
    def parse_test_results(self, output: str):
        """Parse test results from the test output"""
        try:
            lines = output.split('\n')
            in_summary = False
            summary_data = {}
            
            for line in lines:
                if "TEST SUMMARY" in line:
                    in_summary = True
                    continue
                
                if in_summary and "=" in line:
                    break
                
                if in_summary:
                    if "Total Tests:" in line:
                        summary_data['total'] = int(line.split(':')[1].strip())
                    elif "Successful:" in line:
                        summary_data['successful'] = int(line.split(':')[1].strip())
                    elif "Failed:" in line:
                        summary_data['failed'] = int(line.split(':')[1].strip())
                    elif "Success Rate:" in line:
                        summary_data['success_rate'] = float(line.split(':')[1].strip().replace('%', ''))
            
            self.test_results = summary_data
            
        except Exception as e:
            self.print_warning(f"Could not parse test results: {e}")
    
    def check_api_endpoints(self) -> bool:
        """Check if all API endpoints are accessible"""
        self.print_step("Checking API endpoints")
        
        endpoints = [
            ("/health", "Health Check"),
            ("/docs", "API Documentation"),
            ("/templates", "Templates List")
        ]
        
        all_working = True
        
        for endpoint, description in endpoints:
            try:
                response = requests.get(f"http://localhost:3050{endpoint}", timeout=10)
                if response.status_code < 400:
                    self.print_success(f"{description}: OK (HTTP {response.status_code})")
                else:
                    self.print_warning(f"{description}: WARNING (HTTP {response.status_code})")
                    all_working = False
            except Exception as e:
                self.print_error(f"{description}: FAILED ({e})")
                all_working = False
        
        return all_working
    
    def print_setup_summary(self):
        """Print a summary of the setup process"""
        self.print_header("SETUP SUMMARY")
        
        print(f"Project Directory: {self.project_dir}")
        print(f"Docker Running: {'Yes' if self.docker_running else 'No'}")
        print(f"Containers Running: {'Yes' if self.containers_running else 'No'}")
        print(f"API Healthy: {'Yes' if self.api_healthy else 'No'}")
        
        if self.test_results:
            print(f"\nTest Results:")
            print(f"  Total Tests: {self.test_results.get('total', 'N/A')}")
            print(f"  Successful: {self.test_results.get('successful', 'N/A')}")
            print(f"  Failed: {self.test_results.get('failed', 'N/A')}")
            print(f"  Success Rate: {self.test_results.get('success_rate', 'N/A')}%")
        
        print(f"\nAPI Endpoints:")
        print(f"  Health Check: http://localhost:3050/health")
        print(f"  API Documentation: http://localhost:3050/docs")
        print(f"  Templates API: http://localhost:3050/templates")
        
        if self.api_healthy:
            print(f"\nSetup completed successfully!")
            print(f"   The Templates API is now running and ready for use.")
        else:
            print(f"\nSetup completed with issues.")
            print(f"   Please check the logs above for details.")
    
    def run_setup(self) -> bool:
        """Run the complete setup process"""
        self.print_header("TEMPLATES API SETUP")
        print("This script will set up the complete Templates API project from scratch.")
        print("Make sure Docker Desktop is running before proceeding.\n")
        
        try:
            # Step 1: Check Docker Desktop
            if not self.check_docker_desktop():
                return False
            
            # Step 2: Cleanup existing instances
            self.cleanup_existing_instances()
            
            # Step 3: Check project files
            if not self.check_project_files():
                return False
            
            # Step 4: Setup Node.js dependencies
            if not self.setup_node_dependencies():
                return False
            
            # Step 5: Build Docker image
            if not self.build_docker_image():
                return False
            
            # Step 6: Start services
            if not self.start_services():
                return False
            
            # Step 7: Wait for services to be healthy
            if not self.wait_for_services():
                return False
            
            # Step 8: Check API endpoints
            if not self.check_api_endpoints():
                self.print_warning("Some API endpoints are not responding correctly")
            
            # Step 9: Run API tests
            if not self.run_api_tests():
                self.print_warning("API tests had issues")
            
            # Step 10: Print summary
            self.print_setup_summary()
            
            return self.api_healthy
            
        except KeyboardInterrupt:
            self.print_error("Setup interrupted by user")
            return False
        except Exception as e:
            self.print_error(f"Unexpected error during setup: {e}")
            return False


def main():
    """Main function"""
    setup_manager = SetupManager()
    
    try:
        success = setup_manager.run_setup()
        sys.exit(0 if success else 1)
    except Exception as e:
        print(f"Fatal error: {e}")
        sys.exit(1)


if __name__ == "__main__":
    main()
