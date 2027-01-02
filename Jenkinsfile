pipeline {
  agent any

  options {
    disableConcurrentBuilds()
    timeout(time: 60, unit: 'MINUTES')
    buildDiscarder(logRotator(numToKeepStr: '10'))
    timestamps()
  }

  environment {
    SUT = 'infra/sut/docker-compose.yml'
    CYPRESS_BASE_URL = 'http://qa-app:8080'
  }

  stages {
    stage('Install packages') {
      steps {
        sh 'npm ci'
      }
    }

    stage('Find test cases') {
      steps {
        script {
          env.FEATURES = sh(
            script: 'find cypress/e2e -name "*.feature" 2>/dev/null | wc -l',
            returnStdout: true
          ).trim()
          echo "Feature files found: ${env.FEATURES}"
          if (env.FEATURES == '0') {
            unstable('This branch has no .feature files, so no tests were run.')
          }
        }
      }
    }

    stage('Choose tests') {
      when { expression { env.FEATURES != '0' } }
      steps {
        script {
          env.SPEC = 'cypress/e2e/**/*.feature'
          if (env.CHANGE_TARGET) {
            def spec = sh(
              script: '''
                git fetch -q --no-tags origin "+refs/heads/$CHANGE_TARGET:refs/remotes/origin/$CHANGE_TARGET" || true
                git diff --name-only "origin/$CHANGE_TARGET...HEAD" \\
                  | sed -nE 's#^cypress/(e2e|support/step_definitions)/([^/]+)/.*#\\2#p' \\
                  | sort -u \\
                  | while read -r m; do
                      if find "cypress/e2e/$m" -name "*.feature" 2>/dev/null | grep -q .; then
                        echo "cypress/e2e/$m/**/*.feature"
                      fi
                    done \\
                  | paste -sd, -
              ''',
              returnStdout: true
            ).trim()
            if (spec) { env.SPEC = spec }
          }
          echo "Tests to run: ${env.SPEC}"
        }
      }
    }

    stage('Check steps') {
      when { expression { env.FEATURES != '0' } }
      steps {
        catchError(buildResult: 'FAILURE', stageResult: 'FAILURE') {
          sh 'npm run check:steps'
        }
      }
    }

    stage('Start app and database') {
      when { expression { env.FEATURES != '0' } }
      steps {
        sh '''
          docker compose -f "$SUT" down -v --remove-orphans
          docker compose -f "$SUT" up -d

          for i in $(seq 1 60); do
            if curl -fs "$CYPRESS_BASE_URL/api/health" > /dev/null; then
              echo "QA app is ready"
              exit 0
            fi
            sleep 3
          done
          echo "QA app did not become ready in time"
          exit 1
        '''
      }
    }

    stage('Run Cypress tests') {
      when { expression { env.FEATURES != '0' } }
      steps {
        withCredentials([
          usernamePassword(credentialsId: 'qa-admin', usernameVariable: 'ADMIN_USER', passwordVariable: 'ADMIN_PASS'),
          usernamePassword(credentialsId: 'qa-client', usernameVariable: 'CLIENT_USER', passwordVariable: 'CLIENT_PASS')
        ]) {
          sh '''
            node -e '
              const e = process.env;
              require("fs").writeFileSync("cypress.env.json", JSON.stringify({
                adminUsername: e.ADMIN_USER, adminPassword: e.ADMIN_PASS,
                clientUsername: e.CLIENT_USER, clientPassword: e.CLIENT_PASS
              }));
            '
            npx cypress run --spec "$SPEC" --reporter junit --reporter-options "mochaFile=cypress/reports/junit-[hash].xml"
          '''
        }
      }
    }
  }

  post {
    always {
      junit testResults: 'cypress/reports/*.xml', allowEmptyResults: true
      sh 'npm run allure:report || true'
      archiveArtifacts artifacts: 'cypress/reports/**, cypress/screenshots/**, cypress/videos/**, allure-report/**', allowEmptyArchive: true
    }
    unsuccessful {
      sh 'docker compose -f "$SUT" logs --tail 100 qa-app || true'
    }
    cleanup {
      sh 'docker compose -f "$SUT" down -v --remove-orphans || true'
      cleanWs()
    }
  }
}