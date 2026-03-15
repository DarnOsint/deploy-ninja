#!/usr/bin/env node
'use strict';

const { program } = require('commander');
const chalk       = require('chalk');
const inquirer    = require('inquirer');
const ora         = require('ora');
const { execa }   = require('execa');
const path        = require('path');
const fs          = require('fs');

const { detectProject, PLATFORM_INFO } = require('./detect');

const VERSION = '1.0.0';

function banner() {
  console.log('');
  console.log(chalk.bold.red('  ██████╗ ███████╗██████╗ ██╗      ██████╗ ██╗   ██╗'));
  console.log(chalk.bold.yellow('  ██╔══██╗██╔════╝██╔══██╗██║     ██╔═══██╗╚██╗ ██╔╝'));
  console.log(chalk.bold.green('  ██║  ██║█████╗  ██████╔╝██║     ██║   ██║ ╚████╔╝ '));
  console.log(chalk.bold.cyan('  ██║  ██║██╔══╝  ██╔═══╝ ██║     ██║   ██║  ╚██╔╝  '));
  console.log(chalk.bold.blue('  ██████╔╝███████╗██║     ███████╗╚██████╔╝   ██║   '));
  console.log(chalk.bold.magenta('  ╚═════╝ ╚══════╝╚═╝     ╚══════╝ ╚═════╝    ╚═╝   '));
  console.log('');
  console.log(chalk.bold.white('  ███╗   ██╗██╗███╗   ██╗     ██╗ █████╗ '));
  console.log(chalk.bold.white('  ████╗  ██║██║████╗  ██║     ██║██╔══██╗'));
  console.log(chalk.bold.white('  ██╔██╗ ██║██║██╔██╗ ██║     ██║███████║'));
  console.log(chalk.bold.white('  ██║╚██╗██║██║██║╚██╗██║██   ██║██╔══██║'));
  console.log(chalk.bold.white('  ██║ ╚████║██║██║ ╚████║╚█████╔╝██║  ██║'));
  console.log(chalk.bold.white('  ╚═╝  ╚═══╝╚═╝╚═╝  ╚═══╝ ╚════╝ ╚═╝  ╚═╝'));
  console.log('');
  console.log(chalk.dim('  Unified deployment CLI') + chalk.dim(` v${VERSION}`));
  console.log('');
}

async function checkCLIInstalled(platform) {
  const info = PLATFORM_INFO[platform];
  try {
    await execa(info.checkCmd[0], info.checkCmd.slice(1), { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

async function runDeploy(platform, opts, detection) {
  const info = PLATFORM_INFO[platform];
  const isProd = opts.prod || false;

  // Check CLI is installed
  const installed = await checkCLIInstalled(platform);
  if (!installed) {
    console.error(chalk.red(`  ✗ ${info.name} CLI not installed`));
    console.error(chalk.dim(`  Install it with: ${info.installHint}`));
    process.exit(1);
  }

  // Build step (if applicable)
  if (detection.buildCmd && opts.build !== false) {
    const buildSpinner = ora({ text: chalk.dim(`  Building (${detection.buildCmd})...`), spinner: 'dots' }).start();
    try {
      await execa('sh', ['-c', detection.buildCmd], { stdio: 'pipe' });
      buildSpinner.succeed(chalk.green('  Build successful'));
    } catch (err) {
      buildSpinner.fail(chalk.red('  Build failed'));
      console.error(chalk.red(`  ${err.stderr || err.message}`));
      process.exit(1);
    }
  }

  // Deploy
  const deploySpinner = ora({
    text: chalk.dim(`  Deploying to ${info.name}${isProd ? ' (production)' : ' (preview)'}...`),
    spinner: 'dots',
  }).start();

  try {
    const cmd = info.deployCmd(isProd, detection.outputDir);
    const proc = execa(cmd[0], cmd.slice(1), { stdio: 'pipe' });

    // Stream output
    let output = '';
    proc.stdout?.on('data', (d) => { output += d.toString(); });
    proc.stderr?.on('data', (d) => { output += d.toString(); });

    await proc;

    deploySpinner.succeed(chalk.bold.green(`  ✓ Deployed to ${info.name}!`));
    console.log('');

    // Extract URL from output
    const urlMatch = output.match(/https:\/\/[^\s]+/);
    if (urlMatch) {
      console.log(chalk.dim('  URL: ') + chalk.cyan(urlMatch[0]));
    }

    console.log('');
    return output;
  } catch (err) {
    deploySpinner.fail(chalk.red(`  Deployment to ${info.name} failed`));
    console.error(chalk.red(`  ${err.stderr || err.message}`));
    process.exit(1);
  }
}

// ─── deploy command ────────────────────────────────────────────────────────────
program
  .name('deploy-ninja')
  .description('Unified deployment CLI — auto-detects framework and deploys to the right platform')
  .version(VERSION);

program
  .command('deploy', { isDefault: true })
  .description('Deploy the current project (auto-detects platform)')
  .option('-p, --platform <platform>', 'Force platform: vercel, railway, netlify')
  .option('--prod', 'Deploy to production (not preview)')
  .option('--no-build', 'Skip build step')
  .option('--dry-run', 'Show what would be deployed without deploying')
  .action(async (opts) => {
    banner();

    const cwd = process.cwd();
    const detection = detectProject(cwd);

    // Display detected info
    console.log(chalk.bold('  ── Project Detection ───────────────────'));
    console.log('');
    console.log(`  ${chalk.dim('Framework:')}  ${chalk.bold.white(detection.framework)}`);
    console.log(`  ${chalk.dim('Platform:')}   ${chalk.bold.cyan(detection.platform)}`);
    if (detection.buildCmd) {
      console.log(`  ${chalk.dim('Build cmd:')}  ${chalk.dim(detection.buildCmd)}`);
    }
    if (detection.outputDir) {
      console.log(`  ${chalk.dim('Output dir:')} ${chalk.dim(detection.outputDir)}`);
    }
    console.log('');

    // Allow user to override platform
    let platform = opts.platform || detection.platform;

    if (!opts.platform) {
      const { confirmed } = await inquirer.prompt([{
        type: 'confirm',
        name: 'confirmed',
        message: `Deploy to ${chalk.bold(PLATFORM_INFO[platform]?.name || platform)}${opts.prod ? ' (production)' : ' (preview)'}?`,
        default: true,
      }]);

      if (!confirmed) {
        const { selectedPlatform } = await inquirer.prompt([{
          type: 'list',
          name: 'selectedPlatform',
          message: 'Choose deployment platform:',
          choices: [
            { name: '▲ Vercel', value: 'vercel' },
            { name: '🚂 Railway', value: 'railway' },
            { name: '◆ Netlify', value: 'netlify' },
          ],
        }]);
        platform = selectedPlatform;
      }
    }

    if (!PLATFORM_INFO[platform]) {
      console.error(chalk.red(`  ✗ Unknown platform: ${platform}`));
      console.error(chalk.dim('  Supported: vercel, railway, netlify'));
      process.exit(1);
    }

    if (opts.dryRun) {
      console.log(chalk.yellow('  [dry-run] Would deploy:'));
      console.log(`  Platform: ${platform}`);
      console.log(`  Command:  ${PLATFORM_INFO[platform].deployCmd(opts.prod, detection.outputDir).join(' ')}`);
      return;
    }

    await runDeploy(platform, opts, detection);
  });

// ─── status command ─────────────────────────────────────────────────────────
program
  .command('status')
  .description('Check which deployment CLIs are installed')
  .action(async () => {
    banner();

    console.log(chalk.bold('  ── Platform CLI Status ─────────────────'));
    console.log('');

    for (const [key, info] of Object.entries(PLATFORM_INFO)) {
      const installed = await checkCLIInstalled(key);
      const icon = installed ? chalk.green('✓') : chalk.red('✗');
      const status = installed ? chalk.green('installed') : chalk.red('not installed');
      const hint = installed ? '' : chalk.dim(` — install with: ${info.installHint}`);
      console.log(`  ${icon} ${chalk.bold(info.name.padEnd(12))} ${status}${hint}`);
    }

    console.log('');
    console.log(chalk.bold('  ── Current Directory ───────────────────'));
    console.log('');

    const detection = detectProject();
    console.log(`  ${chalk.dim('Framework:')} ${chalk.bold(detection.framework)}`);
    console.log(`  ${chalk.dim('Suggested:')} ${chalk.bold.cyan(detection.platform)}`);
    console.log('');
  });

// ─── detect command ──────────────────────────────────────────────────────────
program
  .command('detect')
  .description('Show what deploy-ninja detects about the current project')
  .action(() => {
    banner();
    const detection = detectProject();
    console.log(chalk.bold('  ── Detection Results ───────────────────'));
    console.log('');
    console.log(JSON.stringify(detection, null, 2).split('\n').map((l) => '  ' + l).join('\n'));
    console.log('');
  });

program.addHelpText('after', `
  ${chalk.bold('Examples:')}
    ${chalk.cyan('$ deploy-ninja')}                   Auto-detect and deploy (preview)
    ${chalk.cyan('$ deploy-ninja deploy --prod')}     Deploy to production
    ${chalk.cyan('$ deploy-ninja deploy --platform railway --prod')}
    ${chalk.cyan('$ deploy-ninja deploy --dry-run')}  Show what would happen
    ${chalk.cyan('$ deploy-ninja status')}             Check installed CLIs
    ${chalk.cyan('$ deploy-ninja detect')}             Show framework detection

  ${chalk.bold('Supported platforms:')}
    vercel    ▲ Vercel — great for Next.js, Vite, Remix
    railway   🚂 Railway — great for Node servers, Python, Docker
    netlify   ◆ Netlify — great for static sites, Gatsby, CRA

  ${chalk.bold('Support:')}
    SOL: DScse4Skd1JpW3sc7RrdMeJdZVkUpXw6X98B28Uv9Gmp
    BTC: bc1pzwa89e05x3ym25729tdduc0t77ktpe2xf24mwlw6ryamx3dz6v9q478eul
`);

program.parse(process.argv);

if (!process.argv.slice(2).length) {
  banner();
  program.outputHelp();
}
