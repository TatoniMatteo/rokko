export function isInternalNavigation(input: {
  serviceUrl: string; currentUrl: string; targetUrl: string; redirect?: boolean;
}): boolean;

export function isMeetingLink(value: string): boolean;
export function isAuthenticationNavigation(input: {serviceUrl: string; currentUrl: string; targetUrl: string}): boolean;
