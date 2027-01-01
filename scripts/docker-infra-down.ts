import { runComposeOrExit } from "./docker-infra/compose"

function main(): void {
  runComposeOrExit(["down"])
}

main()
