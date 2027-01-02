// Copyright The OpenTelemetry Authors
// SPDX-License-Identifier: Apache-2.0

use uuid::Uuid;

/// returns a tracking ID
pub fn create_tracking_id() -> String {
    format!("shp-{}", Uuid::new_v4())
}
