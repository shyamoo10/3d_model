import React from 'react'
import { Icon } from './Icons'

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    // Surface the failure in the console for the presenter, never crash the shell.
    console.error('[MIRRA] render error', error, info)
  }

  render() {
    if (this.state.error) {
      return (
        <section className="stage stage-fallback-wrap" aria-label="3D fitting room">
          <div className="stage-fallback">
            <Icon name="alert" size={26} />
            <h3>The 3D view hit a snag</h3>
            <p>
              {this.state.error?.message
                ? String(this.state.error.message).slice(0, 180)
                : 'An unexpected rendering error occurred.'}
            </p>
            <div className="row-2">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => this.setState({ error: null })}
              >
                Try again
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => window.location.reload()}>
                Reload page
              </button>
            </div>
          </div>
        </section>
      )
    }
    return this.props.children
  }
}
