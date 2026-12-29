declare namespace App {
 interface Locals {
  session:import('./server').Session
  bindings:import('./server').Bindings
  cfContext:ExecutionContext
 }
}
