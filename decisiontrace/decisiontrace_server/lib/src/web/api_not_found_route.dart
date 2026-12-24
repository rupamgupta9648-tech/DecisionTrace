import 'dart:async';

import 'package:serverpod/serverpod.dart';

class ApiNotFoundRoute extends Route {
  ApiNotFoundRoute()
    : super(
        path: '**',
        methods: {
          Method.get,
          Method.head,
          Method.post,
          Method.put,
          Method.patch,
          Method.delete,
          Method.options,
        },
      );

  @override
  FutureOr<Result> handleCall(Session session, Request request) {
    return Response.notImplemented(
      body: Body.fromString(
        '{"error":"This API endpoint is not implemented on Serverpod yet."}',
        mimeType: MimeType.json,
      ),
    );
  }
}
