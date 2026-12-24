import 'dart:io';

import 'package:serverpod_cloud_storage/serverpod_cloud_storage.dart';

import 'src/web/api_not_found_route.dart';
import 'src/web/health_route.dart';
import 'src/generated/serverpod.dart';

/// The starting point of the Serverpod server.
void run(List<String> args) async {
  // Initialize Serverpod. The generated Serverpod class is already connected
  // with your project's generated code.
  final pod = Serverpod(args);

  // Configure cloud storage.
  // This setup works with Serverpod Cloud without extra configuration.
  // If you want to use a custom provider for cloud storage, replace these
  // with your preferred provider.
  pod.addCloudStorage(
    await ServerpodCloudProvider.private(
      fallback: () => DatabaseCloudStorage('private'),
    ),
  );
  pod.addCloudStorage(
    await ServerpodCloudProvider.public(
      fallback: () => DatabaseCloudStorage('public'),
    ),
  );

  pod.webServer.addRoute(HealthRoute(), '/api/health');
  pod.webServer.addRoute(ApiNotFoundRoute(), '/api');
  pod.webServer.addRoute(
    SpaRoute(
      Directory('web/app'),
      fallback: File('web/app/index.html'),
    ),
  );

  // Start the server.
  await pod.start();
}
