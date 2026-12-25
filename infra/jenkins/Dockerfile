FROM docker:cli AS dockercli

FROM jenkins/jenkins:lts-jdk21
USER root

# Libraries Cypress needs on Linux, then Node.js 22.
# The sound library has a different name on newer Debian versions.
RUN apt-get update \
 && apt-get install -y --no-install-recommends \
      ca-certificates curl xvfb xauth libgtk-3-0 libgbm1 libnotify4 libnss3 libxss1 libxtst6 \
 && (apt-get install -y --no-install-recommends libasound2t64 \
     || apt-get install -y --no-install-recommends libasound2) \
 && curl -fsSL https://deb.nodesource.com/setup_22.x | bash - \
 && apt-get install -y --no-install-recommends nodejs \
 && node -v \
 && rm -rf /var/lib/apt/lists/*

# Docker CLI and Compose plugin. They control the EC2 host's Docker through the mounted socket.
COPY --from=dockercli /usr/local/bin/docker /usr/local/bin/docker
COPY --from=dockercli /usr/local/libexec/docker/cli-plugins/docker-compose /usr/local/libexec/docker/cli-plugins/docker-compose

USER jenkins
COPY --chown=jenkins:jenkins plugins.txt /usr/share/jenkins/ref/plugins.txt
RUN jenkins-plugin-cli --plugin-file /usr/share/jenkins/ref/plugins.txt
