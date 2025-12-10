import * as pulumi from '@pulumi/pulumi'

import { appLoadBalancer } from './src/load-balancer'
import { orderService } from './src/services/orders'
import { invoiceService } from './src/services/invoices'
import { rabbitMQService } from './src/services/rabbitmq'
import { kongService } from './src/services/kong'

export const ordersId = orderService.service.id
export const invoicesId = invoiceService.service.id
export const rabbitMQId = rabbitMQService.service.id
export const kongId = kongService.service.id
export const rabbitMQAdminUrl = pulumi.interpolate`http://${appLoadBalancer.listeners[0].endpoint.hostname}:15672`