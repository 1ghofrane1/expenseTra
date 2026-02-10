// ══════════════════════════════════════════════
// Expense Tracker – Jenkins CI/CD Pipeline
// ══════════════════════════════════════════════
// Prerequisites:
//   1. Jenkins credentials "dockerhub-creds" (Username/Password) for Docker Hub
//   2. Jenkins credentials "github-creds" (Username/Password or SSH) for Git push
//   3. Docker installed on the Jenkins agent
//   4. kubectl + helm configured on the Jenkins agent (for deploy stage)

pipeline {
    agent any

    environment {
        // ── Change these to match YOUR Docker Hub username ──
        DOCKERHUB_USER     = 'YOUR_DOCKERHUB_USERNAME'
        BACKEND_IMAGE      = "${DOCKERHUB_USER}/expense-tracker-backend"
        FRONTEND_IMAGE     = "${DOCKERHUB_USER}/expense-tracker-frontend"
        IMAGE_TAG           = "${BUILD_NUMBER}"
    }

    stages {

        // ── Stage 1: Checkout source code ──
        stage('Checkout') {
            steps {
                // Pull the latest code from GitHub/GitLab
                checkout scm
            }
        }

        // ── Stage 2: Build Docker images ──
        stage('Build Docker Images') {
            parallel {
                stage('Build Backend') {
                    steps {
                        script {
                            echo "🔨 Building backend image: ${BACKEND_IMAGE}:${IMAGE_TAG}"
                            sh "docker build -t ${BACKEND_IMAGE}:${IMAGE_TAG} -t ${BACKEND_IMAGE}:latest ./backend"
                        }
                    }
                }
                stage('Build Frontend') {
                    steps {
                        script {
                            echo "🔨 Building frontend image: ${FRONTEND_IMAGE}:${IMAGE_TAG}"
                            sh """
                                docker build \
                                    --build-arg VITE_API_BASE_URL=http://localhost:3001 \
                                    -t ${FRONTEND_IMAGE}:${IMAGE_TAG} \
                                    -t ${FRONTEND_IMAGE}:latest \
                                    ./frontend
                            """
                        }
                    }
                }
            }
        }

        // ── Stage 3: Push images to Docker Hub ──
        stage('Push to Docker Hub') {
            steps {
                script {
                    // Login to Docker Hub using Jenkins credentials
                    withCredentials([usernamePassword(
                        credentialsId: 'dockerhub-creds',
                        usernameVariable: 'DOCKER_USER',
                        passwordVariable: 'DOCKER_PASS'
                    )]) {
                        sh "echo ${DOCKER_PASS} | docker login -u ${DOCKER_USER} --password-stdin"

                        echo "📤 Pushing backend image..."
                        sh "docker push ${BACKEND_IMAGE}:${IMAGE_TAG}"
                        sh "docker push ${BACKEND_IMAGE}:latest"

                        echo "📤 Pushing frontend image..."
                        sh "docker push ${FRONTEND_IMAGE}:${IMAGE_TAG}"
                        sh "docker push ${FRONTEND_IMAGE}:latest"
                    }
                }
            }
        }

        // ── Stage 4: Deploy to Kubernetes via Helm ──
        stage('Deploy to Kubernetes') {
            steps {
                script {
                    echo "🚀 Deploying to Kubernetes with Helm..."
                    sh """
                        helm upgrade --install expense-tracker ./helm/expense-tracker \
                            --set backend.image.repository=${BACKEND_IMAGE} \
                            --set backend.image.tag=${IMAGE_TAG} \
                            --set frontend.image.repository=${FRONTEND_IMAGE} \
                            --set frontend.image.tag=${IMAGE_TAG}
                    """
                }
            }
        }
    }

    post {
        success {
            echo '✅ Pipeline completed successfully!'
        }
        failure {
            echo '❌ Pipeline failed. Check the logs above.'
        }
        always {
            // Clean up Docker login credentials
            sh 'docker logout || true'
        }
    }
}
