import * as React from "react";
import * as SDK from "azure-devops-extension-sdk";

export default class NewBranchDialog extends React.Component<{}, any> {
  constructor(props: {}) {
    super(props);
    this.state = {
      branchName: '',
      sourceRef: ''
    };
  }

  private dismiss = () => {
    const result = undefined;
    const config = SDK.getConfiguration();
    if (config.dialog) {
      config.dialog.close(result);
    } else if (config.panel) {
      config.panel.close(result);
    }
  }

  private handleComplete = () => {
    // Handle the branch creation logic here
    console.log('Creating compliant branch with name:', this.state.branchName);
    this.dismiss();
  }

  public async componentDidMount() {
    SDK.init();
    await SDK.ready();

    const config = SDK.getConfiguration();
    console.log('config', config);

    await SDK.notifyLoadSucceeded();
    SDK.resize();
  }

  public render(): JSX.Element {
    return (
      <div style={{ padding: '20px', fontFamily: '"Segoe UI", Tahoma, Geneva, Verdana, sans-serif' }}>
        <h2>New Compliant Branch</h2>
        <div style={{ marginBottom: '20px' }}>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
            Branch Name:
          </label>
          <input
            type="text"
            value={this.state.branchName}
            onChange={(e) => this.setState({ branchName: e.target.value })}
            placeholder="Enter branch name..."
            style={{
              width: '100%',
              padding: '8px',
              border: '1px solid #ccc',
              borderRadius: '4px',
              fontSize: '14px'
            }}
          />
        </div>
        <div style={{ marginBottom: '20px' }}>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
            Source Branch:
          </label>
          <input
            type="text"
            value={this.state.sourceRef}
            onChange={(e) => this.setState({ sourceRef: e.target.value })}
            placeholder="main"
            style={{
              width: '100%',
              padding: '8px',
              border: '1px solid #ccc',
              borderRadius: '4px',
              fontSize: '14px'
            }}
          />
        </div>
        <div style={{ 
          display: 'flex', 
          justifyContent: 'flex-end', 
          gap: '10px',
          marginTop: '30px',
          borderTop: '1px solid #eee',
          paddingTop: '20px'
        }}>
          <button
            onClick={this.dismiss}
            style={{
              padding: '8px 16px',
              border: '1px solid #ccc',
              backgroundColor: '#fff',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '14px'
            }}
          >
            Cancel
          </button>
          <button
            onClick={this.handleComplete}
            disabled={!this.state.branchName.trim()}
            style={{
              padding: '8px 16px',
              border: 'none',
              backgroundColor: this.state.branchName.trim() ? '#0078d4' : '#ccc',
              color: 'white',
              borderRadius: '4px',
              cursor: this.state.branchName.trim() ? 'pointer' : 'not-allowed',
              fontSize: '14px'
            }}
          >
            Create Branch
          </button>
        </div>
      </div>
    );
  }
}