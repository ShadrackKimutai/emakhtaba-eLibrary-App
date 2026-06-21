import { Component } from 'react';

export default class ErrorBoundary extends Component {
    constructor(props) {
        super(props);
        this.state = { error: null };
    }

    static getDerivedStateFromError(error) {
        return { error };
    }

    render() {
        if (this.state.error) {
            return (
                <div className="min-h-[40vh] flex flex-col items-center justify-center text-center px-4">
                    <p className="text-gray-400 text-sm mb-3">Something went wrong on this page.</p>
                    <button
                        onClick={() => this.setState({ error: null })}
                        className="text-sm text-indigo-600 hover:underline"
                    >
                        Try again
                    </button>
                </div>
            );
        }
        return this.props.children;
    }
}
