/** HTTP transport config for product headless hooks. */
export type HeadlessConfig = {
  http: {
    baseUrl: string
  }
}

let headlessConfig: HeadlessConfig = {
  http: {
    baseUrl: "",
  },
}

export function createHeadlessConfig(baseUrl: string): HeadlessConfig {
  return {
    http: {
      baseUrl,
    },
  }
}

export function setHeadlessConfig(config: HeadlessConfig): void {
  headlessConfig = config
}

export function getHeadlessConfig(): HeadlessConfig {
  return headlessConfig
}
