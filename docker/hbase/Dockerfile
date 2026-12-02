FROM eclipse-temurin:11-jdk-jammy

ENV HBASE_VERSION=2.5.8 \
    HBASE_HOME=/opt/hbase \
    PATH="/opt/hbase/bin:${PATH}"

RUN apt-get update && apt-get install -y --no-install-recommends \
      curl \
      ca-certificates \
      netcat-openbsd \
      procps \
    && rm -rf /var/lib/apt/lists/* \
    && curl -fsSL "https://archive.apache.org/dist/hbase/${HBASE_VERSION}/hbase-${HBASE_VERSION}-bin.tar.gz" -o /tmp/hbase.tar.gz \
    && tar -xzf /tmp/hbase.tar.gz -C /opt \
    && mv "/opt/hbase-${HBASE_VERSION}" "${HBASE_HOME}" \
    && rm -f /tmp/hbase.tar.gz \
    && sed -i 's|^# export JAVA_HOME=.*|export JAVA_HOME=/opt/java/openjdk|' "${HBASE_HOME}/conf/hbase-env.sh"

COPY docker/hbase/hbase-site.xml "${HBASE_HOME}/conf/hbase-site.xml"
COPY docker/hbase/start-hbase.sh /usr/local/bin/start-hbase.sh
RUN sed -i 's/\r$//' /usr/local/bin/start-hbase.sh && chmod +x /usr/local/bin/start-hbase.sh

VOLUME ["/var/lib/hbase-data"]

EXPOSE 2181 9090 9095 16000 16010

HEALTHCHECK --interval=10s --timeout=5s --start-period=35s --retries=6 \
  CMD nc -z 127.0.0.1 9090 || exit 1

CMD ["/usr/local/bin/start-hbase.sh"]
