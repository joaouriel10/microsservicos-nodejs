import * as awsx from "@pulumi/awsx";
import * as pulumi from "@pulumi/pulumi";

import { cluster } from "../cluster";
import { amqpListener } from "./rabbitmq";
import { invoicesDockerImage } from "../images/invoices";
import { appLoadBalancer } from "../load-balancer";

const invoicesTargetGroup = appLoadBalancer.createTargetGroup('invoices-target', {
  port: 3334,
  protocol: 'HTTP',
  healthCheck: {
    path: '/health',
    protocol: 'HTTP',
  },
})

export const invoicesHttpListener = appLoadBalancer.createListener('invoices-listener', {
  port: 3334,
  protocol: 'HTTP',
  targetGroup: invoicesTargetGroup,
})

export const invoiceService = new awsx.classic.ecs.FargateService("fargate-invoices", {
  cluster,
  desiredCount: 1,
  waitForSteadyState: false, // Somente subir a imagem
  taskDefinitionArgs: {
    container: {
      image: invoicesDockerImage.ref,
      cpu: 256,
      memory: 512,
      portMappings: [invoicesHttpListener],
      environment: [
        {
          name: 'BROKER_URL',
          value: pulumi.interpolate`amqp://admin:admin@${amqpListener.endpoint.hostname}:${amqpListener.endpoint.port}`
        },
        {
          name: "DATABASE_URL",
          value: pulumi.secret('DATABASE_URL_INVOICES'),
        },
        {
          name: "OTEL_TRACES_EXPORTER",
          value: "otlp"
        },
        {
          name: "OTEL_SERVICE_NAME",
          value: "invoices"
        },
        {
          name: "OTEL_EXPORTER_OTLP_ENDPOINT",
          value: "https://otlp-gateway-prod-sa-east-1.grafana.net/otlp"
        },
        {
          name: "OTEL_EXPORTER_OTLP_HEADERS",
          value: pulumi.secret('OTEL_EXPORTER_OTLP_HEADERS')
        },
        {
          name: "OTEL_NODE_ENABLED_INSTRUMENTATIONS",
          value: "http,fastify,pg,amqplib"
        },
        {
          name: "OTEL_RESOURCE_ATTRIBUTES",
          value: "service.name=invoices,service.namespace=node-microsservice"
        },
        {
          name: "OTEL_NODE_RESOURCE_DETECTORS",
          value: "env,host,os"
        }
      ]
    }
  }
})