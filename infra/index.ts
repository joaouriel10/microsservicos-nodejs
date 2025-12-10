import * as pulumi from "@pulumi/pulumi";
import * as aws from "@pulumi/aws";
import * as awsx from "@pulumi/awsx";
import * as docker from "@pulumi/docker-build";

const ordersECRRepository = new awsx.ecr.Repository("orders-ecr", {
  forceDelete: true,
});

export const ordersECRToken = aws.ecr.getAuthorizationTokenOutput({
  registryId: ordersECRRepository.repository.registryId,
});

const orcdersDockerImage = new docker.Image("orders-image", {
  tags: [
    pulumi.interpolate`${ordersECRRepository.repository.repositoryUrl}:latest`,
  ],
  context: {
    location: '../app-orders',
  },
  push: true,
  platforms: [
    "linux/amd64",
  ],
  registries: [
    {
      address: ordersECRRepository.repository.repositoryUrl,
      username: ordersECRToken.userName,
      password: ordersECRToken.password,
    }
  ]
});

// ECS + Fargate Cluster

const cluster = new awsx.classic.ecs.Cluster("app-cluster");

const orderService = new awsx.classic.ecs.FargateService("orders-service", {
  cluster,
  desiredCount: 1,
  waitForSteadyState: false, // Somente subir a imagem
  taskDefinitionArgs: {
    container: {
      image: orcdersDockerImage.ref,
      cpu: 256,
      memory: 512,
    }
  }
})