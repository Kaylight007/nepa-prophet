import { Component } from 'react';
import { ErrorState } from './ui.jsx';

/** Shows a plain-words error instead of a blank screen if a screen fails to render. */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidUpdate(prev) {
    if (this.state.failed && prev.resetKey !== this.props.resetKey) this.setState({ failed: false });
  }

  render() {
    return this.state.failed ? <ErrorState /> : this.props.children;
  }
}
