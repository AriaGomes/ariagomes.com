import React from "react";
// A failed optional model should leave the rest of the scene usable.
export class AssetBoundary extends React.Component<
  React.PropsWithChildren<{ onFailure?: () => void }>
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFailure?.();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
