// A figure that cannot be drawn says so in its own place. The rest of the page stays as it is.
import { Component, type ReactNode } from "react";

export class Guard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    return this.state.failed ? <p className="app-state" role="alert">This figure could not be drawn. Reload the page to try again.</p> : this.props.children;
  }
}
