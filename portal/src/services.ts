export type ProviderMode = "development" | "production";
export interface PaymentService {
  mode: ProviderMode;
  createCheckout(input:{organizationId:string;planId:string}):Promise<{checkoutUrl:string}>;
  verifyEvent(input:{signature:string;payload:unknown}):Promise<{eventId:string;status:"succeeded"|"failed"}>;
}
export interface ProvisioningService {
  mode: ProviderMode;
  provision(input:{organizationId:string;blueprintId:string}):Promise<{jobId:string}>;
  getStatus(jobId:string):Promise<{status:"queued"|"running"|"ready"|"failed";workspaceUrl?:string}>;
}
export interface DomainService {
  mode: ProviderMode;
  verify(domain:string):Promise<{verified:boolean}>;
}
export interface NotificationService {
  mode: ProviderMode;
  send(input:{recipient:string;template:string;data:Record<string,unknown>}):Promise<{messageId:string}>;
}

export const providerModes = {
  payments: "development",
  provisioning: "development",
  domains: "development",
  notifications: "development"
} satisfies Record<string,ProviderMode>;

export const developmentServices = {
  payment: {
    mode:"development" as const,
    async createCheckout(_input:{organizationId:string;planId:string}){return {checkoutUrl:"/app/billing?development=true"}},
    async verifyEvent(_input:{signature:string;payload:unknown}){return {eventId:`dev_${Date.now()}`,status:"succeeded" as const}}
  } satisfies PaymentService,
  provisioning: {
    mode:"development" as const,
    async provision({organizationId}:{organizationId:string;blueprintId:string}){return {jobId:`dev_${organizationId}_${Date.now()}`}},
    async getStatus(_jobId:string){return {status:"ready" as const,workspaceUrl:"/app/workspace?development=true"}}
  } satisfies ProvisioningService,
  domain: {
    mode:"development" as const,
    async verify(domain:string){return {verified:/^[a-z0-9][a-z0-9.-]+\.[a-z]{2,}$/.test(domain)}}
  } satisfies DomainService,
  notification: {
    mode:"development" as const,
    async send(_input:{recipient:string;template:string;data:Record<string,unknown>}){return {messageId:`dev_${Date.now()}`}}
  } satisfies NotificationService
};