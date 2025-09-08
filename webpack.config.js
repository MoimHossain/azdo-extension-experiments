const path = require('path');
const CopyWebpackPlugin = require('copy-webpack-plugin');

module.exports = {
    entry: {
        'branch-action/branch-action': './src/contributions/branch-action/index.tsx',
        'compliant-branch/compliant-branch': './src/contributions/compliant-branch/index.tsx',
        'branch-compliancy-settings/index': './src/contributions/branch-compliancy-settings/index.tsx'
    },
    output: {
        path: path.resolve(__dirname, 'dist'),
        filename: '[name].js',
        library: 'ReactApp',
        libraryTarget: 'var'
    },
    plugins: [
        new CopyWebpackPlugin({
            patterns: [
                {
                    from: 'src/contributions/branch-action/index.html',
                    to: 'branch-action/index.html'
                },
                {
                    from: 'src/contributions/compliant-branch/index.html',
                    to: 'compliant-branch/index.html'
                },
                {
                    from: 'src/contributions/branch-compliancy-settings/index.html',
                    to: 'branch-compliancy-settings/index.html'
                }
            ]
        })
    ],
    module: {
        rules: [
            {
                test: /\.(ts|tsx|js|jsx)$/,
                exclude: /node_modules/,
                use: {
                    loader: 'babel-loader',
                    options: {
                        presets: [
                            '@babel/preset-env', 
                            '@babel/preset-react',
                            '@babel/preset-typescript'
                        ]
                    }
                }
            }
        ]
    },
    resolve: {
        extensions: ['.ts', '.tsx', '.js', '.jsx']
    },
    externals: {
        'react': 'React',
        'react-dom': 'ReactDOM'
    }
};
